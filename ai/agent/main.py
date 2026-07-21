"""에이전트 서비스 진입점 (FastAPI).

POST /agent/chat : 대화 이력을 받아 SSE로 에이전트 이벤트를 스트리밍.
GET  /agent/health : 헬스체크.

실행:  uvicorn agent.main:app --port 8001
"""

from __future__ import annotations

import json
import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from agent.agent import run_agent

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("hyu-agent")

app = FastAPI(title="HYU Course Scheduler Agent")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatMessage(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=40)


@app.get("/agent/health")
async def health() -> dict:
    return {"status": "ok", "api_key_set": bool(os.getenv("ANTHROPIC_API_KEY"))}


@app.post("/agent/chat")
async def chat(req: ChatRequest) -> StreamingResponse:
    if not os.getenv("ANTHROPIC_API_KEY"):
        async def no_key():
            yield _sse({"type": "error", "message": "서버에 ANTHROPIC_API_KEY가 설정되지 않았습니다."})
        return StreamingResponse(no_key(), media_type="text/event-stream")

    messages = [m.model_dump() for m in req.messages]

    async def event_stream():
        try:
            async for event in run_agent(messages):
                yield _sse(event)
        except Exception as e:
            log.exception("agent run failed")
            yield _sse({"type": "error", "message": f"에이전트 오류: {type(e).__name__}"})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


def _sse(data: dict) -> str:
    return f"data: {json.dumps(data, ensure_ascii=False)}\n\n"
