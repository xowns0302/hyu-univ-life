"""backend_client 단위 테스트 — 실제 백엔드 없이 HTTP를 mock(respx)해서 검증."""

import pytest
import respx
from httpx import Response

from mcp_server import backend_client as api

pytestmark = pytest.mark.asyncio

BASE = api.BACKEND_URL

COURSE = {
    "id": "u-1",
    "name": "자료구조론",
    "professor": "김교수",
    "credits": 3,
    "department": "컴퓨터소프트웨어학부",
    "grade": "2",
    "courseType": "전공핵심",
    "classroom": "IT관 501",
    "capacity": "40/60",
    "avgSatisfaction": 4.2,
    "reviewCount": 12,
    "schedules": [
        {"day": "MON", "startTime": "09:00", "endTime": "10:30"},
        {"day": "WED", "startTime": "09:00", "endTime": "10:30"},
    ],
}


@respx.mock
async def test_search_courses_compacts_response():
    respx.get(f"{BASE}/api/courses").mock(
        return_value=Response(
            200,
            json={
                "content": [COURSE],
                "page": 0, "size": 20, "totalElements": 1, "totalPages": 1, "last": True,
            },
        )
    )
    out = await api.search_courses(search="자료구조", page=0, size=20)
    assert out["totalElements"] == 1
    c = out["courses"][0]
    assert c["schedule"] == "월 09:00-10:30 / 수 09:00-10:30"
    assert "description" not in c  # 컨텍스트 절약: 불필요 필드 제거 확인


@respx.mock
async def test_search_drops_none_params():
    route = respx.get(f"{BASE}/api/courses").mock(
        return_value=Response(200, json={
            "content": [], "page": 0, "size": 20,
            "totalElements": 0, "totalPages": 0, "last": True,
        })
    )
    await api.search_courses(search=None, department="컴퓨터소프트웨어학부", page=0, size=20)
    sent = route.calls[0].request.url
    assert "search" not in str(sent)
    assert "department" in str(sent)


@respx.mock
async def test_course_detail_includes_stats_only_if_reviews_exist():
    detail = {**COURSE, "code": "CSE2010", "college": "공과대학",
              "stats": {"totalReviews": 0}}
    respx.get(f"{BASE}/api/courses/u-1").mock(return_value=Response(200, json=detail))
    out = await api.get_course_detail("u-1")
    assert "reviewStats" not in out


@respx.mock
async def test_wizard_flattens_group_results():
    respx.post(f"{BASE}/api/timetable/wizard").mock(
        return_value=Response(
            200,
            json={
                "timetables": [{
                    "id": "t1",
                    "mandatory": [COURSE],
                    "groupResults": [
                        {"groupIndex": 0, "selectedCourse": COURSE, "included": True},
                        {"groupIndex": 1, "selectedCourse": None, "included": False},
                    ],
                    "totalCredits": 6, "idleMinutes": 90,
                    "groupsIncluded": 1, "totalGroups": 2,
                }],
                "error": None,
            },
        )
    )
    out = await api.run_wizard(["u-1"], [["u-1"], ["u-2"]], 5)
    t = out["timetables"][0]
    assert len(t["courses"]) == 2
    assert t["excludedGroupIndexes"] == [1]
    assert t["groupsIncluded"] == "1/2"


@respx.mock
async def test_wizard_propagates_backend_error_message():
    respx.post(f"{BASE}/api/timetable/wizard").mock(
        return_value=Response(200, json={"timetables": [], "error": "필수 강의 간 충돌"})
    )
    out = await api.run_wizard(["a", "b"], [], 5)
    assert out == {"error": "필수 강의 간 충돌"}
