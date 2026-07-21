"""Claude tool-use 에이전트 루프.

MCP 서버(streamable HTTP)에 클라이언트로 연결해 도구 목록을 받아오고,
Anthropic Messages API의 tool-use 루프를 돌며 사용자의 요청을 처리한다.

이벤트 스트림 (SSE로 프론트에 전달):
  {"type": "tool_call", "name": ..., "input": ...}   도구 호출 시작
  {"type": "tool_result", "name": ..., "summary": ...} 도구 응답 수신
  {"type": "text", "text": ...}                      최종 답변 텍스트 (청크)
  {"type": "done"} / {"type": "error", "message": ...}
"""

from __future__ import annotations

import json
import os
from typing import Any, AsyncIterator

import anthropic
import httpx
from dotenv import load_dotenv
from mcp import ClientSession

load_dotenv()  # ai/.env 파일이 있으면 환경변수로 로드
from mcp.client.streamable_http import streamablehttp_client


def _internal_httpx_factory(
    headers: dict[str, str] | None = None,
    timeout: httpx.Timeout | None = None,
    auth: httpx.Auth | None = None,
) -> httpx.AsyncClient:
    """MCP 서버는 내부 서비스이므로 시스템 프록시를 무시한다."""
    return httpx.AsyncClient(
        headers=headers,
        timeout=timeout or httpx.Timeout(30.0),
        auth=auth,
        follow_redirects=True,
        trust_env=False,
    )

from agent.prompts import SYSTEM_PROMPT

MCP_SERVER_URL = os.getenv("MCP_SERVER_URL", "http://localhost:8765/mcp")
MODEL = os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-5")
MAX_TOOL_ITERATIONS = 12
MAX_TOKENS = 2048

_client: anthropic.AsyncAnthropic | None = None


def _get_client() -> anthropic.AsyncAnthropic:
    """지연 초기화 — 임포트 시점이 아닌 첫 요청 시점에 클라이언트 생성."""
    global _client
    if _client is None:
        _client = anthropic.AsyncAnthropic()  # ANTHROPIC_API_KEY 환경변수 사용
    return _client


def _mcp_tools_to_anthropic(tools) -> list[dict]:
    """MCP tool 스키마 → Anthropic tools 파라미터 형식."""
    return [
        {
            "name": t.name,
            "description": t.description or "",
            "input_schema": t.inputSchema,
        }
        for t in tools.tools
    ]


def _summarize_result(content: Any, limit: int = 120) -> str:
    s = json.dumps(content, ensure_ascii=False, default=str)
    return s[:limit] + ("…" if len(s) > limit else "")


async def run_agent(
    messages: list[dict],
) -> AsyncIterator[dict]:
    """대화 이력을 받아 에이전트 이벤트를 순차적으로 yield 한다.

    messages: [{"role": "user"|"assistant", "content": str}] 형식의 이력.
    """
    async with streamablehttp_client(
        MCP_SERVER_URL, httpx_client_factory=_internal_httpx_factory
    ) as (read, write, _):
        async with ClientSession(read, write) as session:
            await session.initialize()
            tools = _mcp_tools_to_anthropic(await session.list_tools())

            history: list[dict] = list(messages)

            for _ in range(MAX_TOOL_ITERATIONS):
                response = await _get_client().messages.create(
                    model=MODEL,
                    max_tokens=MAX_TOKENS,
                    system=SYSTEM_PROMPT,
                    tools=tools,
                    messages=history,
                )

                # 텍스트 블록은 즉시 스트림으로 내보낸다
                tool_uses = []
                for block in response.content:
                    if block.type == "text" and block.text:
                        yield {"type": "text", "text": block.text}
                    elif block.type == "tool_use":
                        tool_uses.append(block)

                if response.stop_reason != "tool_use" or not tool_uses:
                    yield {"type": "done"}
                    return

                # assistant turn 기록 후 도구 실행
                history.append({"role": "assistant", "content": response.content})
                results = []
                for tu in tool_uses:
                    yield {"type": "tool_call", "name": tu.name, "input": tu.input}
                    try:
                        result = await session.call_tool(tu.name, tu.input)
                        # MCP 콘텐츠 블록에는 annotations 등 Anthropic API가 허용하지
                        # 않는 부가 필드가 있어, 필요한 필드만 추려서 변환한다.
                        payload = []
                        for c in result.content:
                            if c.type == "text":
                                payload.append({"type": "text", "text": c.text})
                            else:
                                payload.append(
                                    {"type": "text", "text": json.dumps(c.model_dump(), default=str)}
                                )
                        is_error = bool(result.isError)
                    except Exception as e:  # MCP transport 레벨 실패
                        payload = [{"type": "text", "text": f"tool transport error: {e}"}]
                        is_error = True
                    yield {
                        "type": "tool_result",
                        "name": tu.name,
                        "is_error": is_error,
                        "summary": _summarize_result(payload),
                    }
                    # 시간표 생성 결과는 프론트가 버전 저장에 쓸 수 있도록
                    # LLM 히스토리와 별개로 구조화된 전체 데이터를 함께 내보낸다.
                    if tu.name == "run_timetable_wizard" and not is_error:
                        try:
                            data = json.loads(payload[0]["text"])
                            if data.get("timetables"):
                                yield {"type": "wizard_result", "timetables": data["timetables"]}
                        except (KeyError, IndexError, json.JSONDecodeError):
                            pass
                    results.append(
                        {
                            "type": "tool_result",
                            "tool_use_id": tu.id,
                            "content": payload,
                            "is_error": is_error,
                        }
                    )
                history.append({"role": "user", "content": results})

            yield {
                "type": "error",
                "message": f"도구 호출 한도({MAX_TOOL_ITERATIONS}회)를 초과했습니다. 요청을 나눠서 다시 시도해 주세요.",
            }
