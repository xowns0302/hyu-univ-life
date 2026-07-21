"""HYU Course Scheduler MCP 서버.

기존 Spring Boot 서비스의 REST API를 MCP 도구로 노출한다.
Streamable HTTP transport로 실행되며, 에이전트 서비스(또는 Claude Desktop 등
임의의 MCP 클라이언트)가 연결해 사용할 수 있다.

실행:  python -m mcp_server.server   (기본 포트 8765)
"""

from __future__ import annotations

import logging
import os

import httpx
from mcp.server.fastmcp import FastMCP

from mcp_server import backend_client as api

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("hyu-mcp")

mcp = FastMCP(
    "hyu-course-scheduler",
    host="0.0.0.0",
    port=int(os.getenv("MCP_PORT", "8765")),
)


def _err(e: Exception) -> dict:
    """예외를 LLM이 읽고 복구 전략을 세울 수 있는 구조화된 에러로 변환."""
    if isinstance(e, httpx.HTTPStatusError):
        return {
            "error": f"backend returned {e.response.status_code}",
            "detail": e.response.text[:300],
        }
    if isinstance(e, httpx.ConnectError):
        return {"error": "backend unreachable", "detail": "Spring Boot 서버가 실행 중인지 확인 필요"}
    return {"error": type(e).__name__, "detail": str(e)[:300]}


@mcp.tool()
async def search_courses(
    search: str | None = None,
    college: str | None = None,
    department: str | None = None,
    credits: int | None = None,
    course_type: str | None = None,
    grade: str | None = None,
    semester: str | None = None,
    page: int = 0,
    size: int = 20,
) -> dict:
    """강의를 검색한다. 모든 파라미터는 선택이며 AND 조건으로 결합된다.

    Args:
        search: 강의명/교수명 키워드 (부분 일치)
        college: 단과대명 (정확한 명칭은 get_filter_options로 확인)
        department: 학과명 (예: '컴퓨터소프트웨어학부')
        credits: 학점 (1~4)
        course_type: 이수구분 (예: '전공핵심', '전공심화', '교양')
        grade: 대상 학년 ('1'~'4')
        semester: 학기 (예: '2026-1', '2026-2'). 지정하지 않으면 여러 학기 강의가 섞여서
            나올 수 있으니, 정확한 값은 get_filter_options의 semesters 목록으로 확인 후
            항상 지정하세요.
        page: 페이지 번호 (0부터)
        size: 페이지 크기 (기본 20, 최대 50 권장)

    Returns:
        totalElements(전체 건수), courses(id/이름/교수/학점/시간표/평점 요약 목록)
    """
    try:
        return await api.search_courses(
            search=search, college=college, department=department,
            credits=credits, courseType=course_type, grade=grade,
            semester=semester, page=page, size=min(size, 50),
        )
    except Exception as e:
        return _err(e)


@mcp.tool()
async def get_course_detail(course_id: str) -> dict:
    """강의 상세 정보를 조회한다. 수강 후기 통계(만족도, 난이도, 과제량 분포 등)가 포함된다.

    Args:
        course_id: search_courses가 반환한 강의 UUID
    """
    try:
        return await api.get_course_detail(course_id)
    except Exception as e:
        return _err(e)


@mcp.tool()
async def get_filter_options() -> dict:
    """검색에 사용 가능한 필터 값 목록(단과대, 학과, 이수구분 등)을 조회한다.

    학과명·단과대명이 불확실할 때 먼저 호출해서 정확한 명칭을 확인하는 용도.
    """
    try:
        return await api.get_filter_options()
    except Exception as e:
        return _err(e)


@mcp.tool()
async def get_reviews(course_id: str, page: int = 0, size: int = 5) -> dict:
    """강의의 수강 후기 텍스트를 조회한다. 강의 분위기·과제·출결 등 정성 정보 파악용.

    Args:
        course_id: 강의 UUID
        page: 페이지 번호 (0부터)
        size: 후기 개수 (기본 5)
    """
    try:
        return await api.get_reviews(course_id, page=page, size=size)
    except Exception as e:
        return _err(e)


@mcp.tool()
async def run_timetable_wizard(
    mandatory_course_ids: list[str],
    groups: list[list[str]],
    max_results: int = 5,
) -> dict:
    """백트래킹 알고리즘으로 충돌 없는 시간표 조합을 생성한다.

    mandatory는 반드시 포함되고, groups는 각 그룹에서 최대 1개씩 선택된다.
    groups[0]이 최고 우선순위. 결과는 (포함 그룹 수 desc, 공강시간 asc)로 정렬된다.

    주의: 모든 ID는 search_courses가 반환한 id(UUID)를 정확히 그대로 복사해야 한다.
    형식이 틀리거나 존재하지 않는 ID는 요청 전체를 실패시킨다.

    Args:
        mandatory_course_ids: 반드시 포함할 강의 UUID 목록 (없으면 빈 배열)
        groups: 우선순위 순 후보 그룹. 예: [["uuid1","uuid2"],["uuid3"]]
            → 그룹0에서 uuid1 또는 uuid2 중 1개, 그룹1에서 uuid3 포함 시도
        max_results: 최대 결과 수 (1~30)

    Returns:
        timetables: 각 조합의 강의 목록, 총 학점, 공강 시간(분), 제외된 그룹
        error: 필수 강의끼리 충돌하는 등 생성 불가 사유 (정상이면 없음)
    """
    try:
        return await api.run_wizard(mandatory_course_ids, groups, max_results)
    except Exception as e:
        return _err(e)


if __name__ == "__main__":
    log.info("Starting HYU MCP server (backend=%s)", api.BACKEND_URL)
    try:
        mcp.run(transport="streamable-http")
    except KeyboardInterrupt:
        log.info("MCP server stopped")
