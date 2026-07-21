"""기존 Spring Boot 백엔드 REST API를 감싸는 HTTP 클라이언트.

MCP 도구는 이 클라이언트를 통해서만 백엔드와 통신한다.
- 타임아웃/에러를 구조화된 dict로 변환해 LLM이 스스로 복구 판단을 할 수 있게 한다.
- LLM 컨텍스트 낭비를 줄이기 위해 응답을 필요한 필드만 남기고 압축한다.
"""

from __future__ import annotations

import os
from typing import Any

import httpx
from dotenv import load_dotenv

load_dotenv()  # ai/.env 파일이 있으면 환경변수로 로드

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8080")
TIMEOUT = httpx.Timeout(10.0, read=30.0)

DAY_KO = {
    "MON": "월", "TUE": "화", "WED": "수", "THU": "목",
    "FRI": "금", "SAT": "토", "SUN": "일",
}


def _schedule_str(schedules: list[dict]) -> str:
    """[{day, startTime, endTime}] → '월 09:00-10:30 / 수 09:00-10:30'"""
    parts = [
        f"{DAY_KO.get(s['day'], s['day'])} {s['startTime']}-{s['endTime']}"
        for s in schedules or []
    ]
    return " / ".join(parts)


def compact_course(c: dict) -> dict:
    """CourseResponse → 에이전트에게 필요한 필드만 남긴 요약."""
    return {
        "id": c["id"],
        "name": c["name"],
        "professor": c.get("professor"),
        "credits": c.get("credits"),
        "department": c.get("department"),
        "grade": c.get("grade"),
        "courseType": c.get("courseType"),
        "schedule": _schedule_str(c.get("schedules", [])),
        "classroom": c.get("classroom"),
        # capacity(잔여석)는 크롤링 시점 스냅샷이라 판단 근거로 무의미 → LLM에 노출하지 않음
        "avgSatisfaction": c.get("avgSatisfaction"),
        "reviewCount": c.get("reviewCount"),
    }


def _client() -> httpx.AsyncClient:
    # trust_env=False: 내부 서비스 호출이므로 시스템 프록시 설정을 무시한다.
    return httpx.AsyncClient(base_url=BACKEND_URL, timeout=TIMEOUT, trust_env=False)


async def _get(path: str, params: dict | None = None) -> Any:
    async with _client() as client:
        resp = await client.get(path, params=params)
        resp.raise_for_status()
        return resp.json()


async def _post(path: str, json: dict) -> Any:
    async with _client() as client:
        resp = await client.post(path, json=json)
        resp.raise_for_status()
        return resp.json()


async def search_courses(**params) -> dict:
    clean = {k: v for k, v in params.items() if v is not None}
    data = await _get("/api/courses", params=clean)
    return {
        "totalElements": data["totalElements"],
        "page": data["page"],
        "totalPages": data["totalPages"],
        "courses": [compact_course(c) for c in data["content"]],
    }


async def get_course_detail(course_id: str) -> dict:
    d = await _get(f"/api/courses/{course_id}")
    out = {
        "id": d["id"],
        "code": d.get("code"),
        "name": d["name"],
        "professor": d.get("professor"),
        "credits": d.get("credits"),
        "college": d.get("college"),
        "department": d.get("department"),
        "grade": d.get("grade"),
        "courseType": d.get("courseType"),
        "area": d.get("area"),
        "teachingMethod": d.get("teachingMethod"),
        "classroom": d.get("classroom"),
        "restriction": d.get("restriction"),
        "competency": d.get("competency"),
        "schedule": _schedule_str(d.get("schedules", [])),
    }
    stats = d.get("stats")
    if stats and stats.get("totalReviews", 0) > 0:
        out["reviewStats"] = {
            "totalReviews": stats["totalReviews"],
            "avgSatisfaction": stats["avgSatisfaction"],
            "avgDifficulty": stats["avgDifficulty"],
            "recommended": stats["recommendedCount"],
            "notRecommended": stats["notRecommendedCount"],
            "workloadDist": stats.get("workloadDist"),
            "attendancePatternDist": stats.get("attendancePatternDist"),
        }
    return out


async def get_filter_options() -> dict:
    return await _get("/api/courses/filters")


async def get_reviews(course_id: str, page: int = 0, size: int = 5) -> dict:
    data = await _get(f"/api/courses/{course_id}/reviews", params={"page": page, "size": size})
    return {
        "totalElements": data["totalElements"],
        "reviews": [
            {
                "satisfaction": r.get("satisfaction"),
                "difficulty": r.get("difficulty"),
                "workload": r.get("workload"),
                "content": r.get("content"),
                "semester": r.get("semester"),
            }
            for r in data["content"]
        ],
    }


async def run_wizard(
    mandatory_course_ids: list[str],
    groups: list[list[str]],
    max_results: int = 5,
) -> dict:
    data = await _post(
        "/api/timetable/wizard",
        json={
            "mandatoryCourseIds": mandatory_course_ids,
            "groups": groups,
            "maxResults": max_results,
        },
    )
    if data.get("error"):
        return {"error": data["error"]}

    timetables = []
    for t in data.get("timetables", []):
        selected = [compact_course(c) for c in t.get("mandatory", [])]
        excluded_groups = []
        for g in t.get("groupResults", []):
            if g.get("included") and g.get("selectedCourse"):
                selected.append(compact_course(g["selectedCourse"]))
            else:
                excluded_groups.append(g.get("groupIndex"))
        timetables.append(
            {
                "id": t.get("id"),
                "totalCredits": t.get("totalCredits"),
                "idleMinutes": t.get("idleMinutes"),
                "groupsIncluded": f'{t.get("groupsIncluded")}/{t.get("totalGroups")}',
                "excludedGroupIndexes": excluded_groups,
                "courses": selected,
            }
        )
    return {"timetables": timetables}
