# HYU 강의 시간표 생성기

> "금요일 공강으로 15학점 시간표 짜줘" — 자연어로 요청하면 AI Agent가 조건을 해석하고, 기존에 구현해 둔 백트래킹 알고리즘이 실제 시간표 조합을 만들어주는 한양대학교 수강신청 서비스입니다.

기존 시간표 서비스는 "필터를 하나씩 고른 뒤 사용자가 직접 강의를 조합"하는 방식이었습니다. 이 프로젝트는 여기에 **MCP(Model Context Protocol) 기반 AI Agent**를 결합해, LLM이 자연어 요청을 검색 조건과 시간표 제약으로 해석하고 후보를 선정하면 **검증된 백트래킹 알고리즘**이 시간 충돌 없는 조합을 생성하도록 역할을 분리했습니다. "무엇을 원하는지 해석하는 일"은 LLM에게, "충돌 없는 조합을 만드는 일"은 알고리즘에게 맡겨 자연어 UX와 신뢰성을 동시에 확보한 것이 이 프로젝트의 핵심입니다.

---

## 프로젝트 배경

기존 시간표 서비스들은 대체로 다음과 같은 한계가 있었습니다.

- 단과대·학과·학년·학기 같은 필터를 사용자가 하나씩 직접 선택해야 함
- "금요일에 공강 만들어줘", "과제 적은 교양 추천해줘" 같은 조건을 자연어로 입력할 방법이 없음
- 필터로 강의를 추려도 실제 시간표 조합은 결국 사람이 손으로 짜야 함

이 문제를 풀기 위해 MCP 기반 AI Agent를 기존 시간표 생성 알고리즘 앞단에 붙였습니다. Agent가 자연어 요청을 실제 검색 조건(학기·학과·학년 등)과 시간표 제약으로 변환하면, 이미 구현되어 있던 백트래킹 알고리즘이 그 조건에 맞는 충돌 없는 조합을 생성합니다. 사용자는 필터를 하나씩 고르지 않고도 대화하듯 원하는 시간표를 요청할 수 있게 됩니다.

---

## 화면

<img width="1287" height="765" alt="image" src="https://github.com/user-attachments/assets/550df132-dc6a-4bf1-b177-5042b387f914" />

*조회 화면*

<img width="1282" height="765" alt="image" src="https://github.com/user-attachments/assets/a274e632-f5d4-4438-a4b0-69d3c6f7b320" />

*AI 시간표 도우미*

<img width="1287" height="761" alt="image" src="https://github.com/user-attachments/assets/4328425c-692a-4a70-b0b7-52f8f80cb953" />

*상세 시간표 요청*

<img width="1285" height="764" alt="image" src="https://github.com/user-attachments/assets/138a873f-c670-47e6-9932-7eecd45cf97a" />

*시간표 조합 생성*

<img width="1282" height="763" alt="image" src="https://github.com/user-attachments/assets/90cfb42a-d0ad-47cc-bd47-63d43f3c9bc1" />

*시간표 생성*

<img width="1335" height="824" alt="image" src="https://github.com/user-attachments/assets/afacfef6-8a5f-425a-870c-d80afda166a8" />

*시간표 화면*

---

## 주요 기능

- **자연어 시간표 생성 (AI 수강 도우미)** — "금공강으로 15학점 짜줘"처럼 말하면 조건 해석부터 시간표 생성까지 대신 처리해줍니다. 필터를 하나씩 고를 필요가 없습니다.
- **시간표 마법사** — 관심 강의를 그룹으로 묶고 우선순위를 매기면, 백트래킹 알고리즘이 충돌 없는 조합을 자동으로 추천합니다.
- **강의 조회** — 단과대·학과·학년·이수구분·학기로 필터링해 원하는 강의를 빠르게 찾을 수 있습니다.
- **관심 목록 & 수동 시간표** — 강의를 담아 순서를 정리하고, 원하면 직접 골라 시간표를 구성할 수도 있습니다.
- **강의 상세 팝업** — 시간표에 담긴 강의를 페이지 이동 없이 그 자리에서 상세 정보와 리뷰까지 확인할 수 있습니다.
- **버전 관리** — 생성된 시간표를 여러 버전으로 저장해 비교하고, 이름 수정·삭제도 자유롭게 할 수 있습니다.
- **강의 리뷰** — 만족도·난이도·출결 방식 등 실제 수강 후기를 확인하고 작성할 수 있습니다 (로그인 필요).

---

## AI Agent 아키텍처

```
┌──────────────┐   SSE    ┌───────────────────┐  MCP (streamable HTTP)  ┌─────────────────┐
│ React 챗 패널 │ ───────► │  Agent Service     │ ──────────────────────► │   MCP Server    │
│ (ChatPanel)  │ ◄─────── │  FastAPI + Claude  │ ◄────────────────────── │   (FastMCP)     │
└──────────────┘          │  tool-use loop     │                         └────────┬────────┘
                          └───────────────────┘                            HTTP   │
                                                                          ┌────────▼────────┐
                                                                          │ Spring Boot API │
                                                                          │  + PostgreSQL   │
                                                                          └─────────────────┘
```

- **MCP 서버** (`ai/mcp_server/`) — 기존 Spring REST API를 5개 MCP 도구로 노출:
  `search_courses`(학기 필터 포함), `get_course_detail`, `get_filter_options`, `get_reviews`, `run_timetable_wizard`.
  Claude Desktop 등 임의의 MCP 클라이언트에서도 연결 가능합니다.
- **에이전트 서비스** (`ai/agent/`) — Claude tool-use 루프. 사용자의 모호한 요청("과제 적은 교양")을
  도구 호출 시퀀스로 변환하고, 결과를 근거로 답변합니다. 도구 호출 과정은 SSE로 실시간 전달됩니다.

---

## 핵심 설계

이 프로젝트에서 가장 신경 쓴 부분은 "LLM에게 무엇을 맡기고, 무엇을 맡기지 않을 것인가"였습니다.

- **학기 필터 필수화** — `search_courses`에 `semester` 파라미터를 명시적으로 두고, 시스템 프롬프트에서 학기가 불명확하면 반드시 `get_filter_options`로 확인한 뒤 검색하도록 강제했습니다. 학기를 생략하면 1학기·2학기 강의가 뒤섞여 나오는 문제를 실제로 겪은 뒤 추가한 안전장치입니다.
- **응답 압축** — 도구 응답에서 LLM 판단에 불필요한 필드(잔여석 등)를 제거하고 시간표를 `"월 09:00-10:30"` 형태의 문자열로 직렬화했습니다. 토큰 사용량과 응답 지연을 함께 줄이기 위한 선택입니다.
- **구조화된 에러** — 백엔드 오류를 `{error, detail}` 형태로 반환해, 모델이 오류 내용을 읽고 재시도할지 조건을 완화할지 스스로 판단할 수 있게 했습니다. 단순 500 에러였다면 모델이 복구 전략을 세울 근거가 없었을 것입니다.
- **백트래킹과 LLM 역할 분리** — 시간표 조합 생성은 LLM이 아닌 기존 백트래킹 알고리즘(`run_timetable_wizard`)에게 전량 위임하고, LLM은 자연어 요구사항 해석과 후보 선정까지만 담당합니다. (배경은 아래 "문제 해결 과정" 참고)
- **Tool 호출 횟수 제한** — 도구 호출 루프는 최대 12회로 제한했습니다. 모델이 같은 도구를 반복 호출하며 무한 루프에 빠지거나 비용이 폭주하는 상황을 막기 위한 가드입니다.

---

## 문제 해결 과정 — LLM에게 시간표를 직접 맡기지 않기로 한 이유

초기에는 LLM이 검색된 강의 후보를 보고 직접 시간표 조합을 구성하는 방식도 고려했습니다. 자연어 요청 하나로 바로 결과까지 낼 수 있어 구조가 단순해지기 때문입니다.

하지만 이 방식은 신뢰할 수 없었습니다. 강의 개수가 늘어날수록 LLM이 시간대를 착각하거나, 그럴듯하지만 실제로는 충돌하는 조합을 만들어내는(hallucination) 경우가 있었고, 그 조합이 실제로 충돌이 없는지 LLM 스스로는 검증할 방법이 없었습니다. 결과가 틀리면 바로 수강신청 실패로 이어지는 도메인이라 받아들이기 어려운 리스크였습니다.

그래서 역할을 다음과 같이 분리했습니다.

- **LLM이 담당하는 일** — 자연어 요구사항 해석(모호한 조건을 구체적인 검색 필터로 변환), 도구 응답을 근거로 한 후보 선정
- **알고리즘이 담당하는 일** — 실제 시간표 조합 생성과 시간 충돌 검증 (`run_timetable_wizard`의 백트래킹 알고리즘)

이 원칙은 시스템 프롬프트에도 절대 규칙으로 명시해, "도구 없이 만든 시간표는 어떤 경우에도 제시하지 않는다"고 못박았습니다. 그 결과:

- 시간 충돌이 있는 시간표가 나올 가능성 자체를 제거
- LLM의 hallucination이 최종 결과에 영향을 주지 않도록 방지
- 이미 구현해 둔 백트래킹 알고리즘을 그대로 재사용
- MCP 도구(`run_timetable_wizard`)가 Claude Desktop 등 다른 클라이언트에서도 쓸 수 있는 독립 컴포넌트로 유지됨

---

## 기술 스택

| 구분 | 기술 |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Zustand, @dnd-kit |
| Backend | Spring Boot 3.2, Spring Security, Spring Data JPA |
| AI Layer | Python 3.12, MCP (Model Context Protocol), Anthropic Claude API, FastAPI |
| Database | PostgreSQL |
| 인증 | JWT (HMAC-SHA256) |
| 배포 | Docker Compose |
| 폰트 | Pretendard |

---

## 프로젝트 구조

```
hyu-course-scheduler/
├── backend/
│   └── src/main/java/com/hyu/coursescheduler/
│       ├── controller/     # REST API 엔드포인트
│       ├── service/        # 비즈니스 로직
│       ├── repository/     # JPA 레포지토리 & Specification
│       ├── entity/         # JPA 엔티티
│       ├── dto/            # 요청/응답 DTO
│       ├── security/       # JWT 인증 필터
│       └── algorithm/      # 시간표 생성 알고리즘
├── frontend/
│   └── src/
│       ├── pages/          # 페이지 컴포넌트 (Home, Timetable, CourseDetail)
│       ├── components/     # 공통 UI 컴포넌트 (ChatPanel = AI 도우미, CourseDetailModal = 강의 상세 팝업)
│       ├── api/            # Axios API 클라이언트 + agent SSE 클라이언트
│       ├── store/          # Zustand 전역 상태 (인증, 관심목록, 강의 검색 조건/결과 캐시)
│       └── types/          # TypeScript 타입 정의
└── ai/
    ├── mcp_server/         # MCP 서버 (Spring API → MCP 도구)
    ├── agent/              # 에이전트 서비스 (FastAPI + Claude tool-use)
    └── tests/              # 도구 래퍼 단위 테스트 (respx mock)
```

> 강의 데이터 크롤러는 한양대 포털 내부 구조에 종속적이고 배포와 무관해 이 저장소에는 포함하지 않았습니다(`.gitignore`의 `crawl/` 처리).

---

## 주요 API

| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/courses` | 강의 목록 조회 (검색어/단과대/학과/학년/이수구분/학기 필터, 페이징) |
| GET | `/api/courses/filters` | 필터 옵션 조회 (단과대, 학과, 학기 등) |
| GET | `/api/courses/{id}` | 강의 상세 조회 |
| GET | `/api/courses/{id}/reviews` | 강의 리뷰 목록 조회 |
| POST | `/api/auth/register` | 회원가입 |
| POST | `/api/auth/login` | 로그인 |
| GET | `/api/basket` | 관심 목록 조회 |
| POST | `/api/basket` | 관심 목록 추가 |
| DELETE | `/api/basket/{courseId}` | 관심 목록에서 제거 |
| POST | `/api/timetable/wizard` | 시간표 마법사 (백트래킹 자동 생성) |
| POST | `/api/reviews` | 리뷰 작성 |

---

## 시간표 마법사 알고리즘

백트래킹 기반으로 동작합니다.

1. **필수 강의** — 반드시 포함, 필수 강의 간 충돌 시 즉시 에러 반환
2. **우선순위 그룹** — 그룹 순서대로 탐색, 그룹 내 강의들 중 충돌 없는 것 선택
3. **그룹 스킵** — 모든 후보가 충돌하면 해당 그룹 스킵 (낮은 우선순위 그룹 스킵 선호)
4. **정렬 기준** — 포함 그룹 수 → 스킵된 그룹의 우선순위 합 → 총 학점 → 공강 시간

---

## 실행 방법

### 사전 준비

- Java 17
- Node.js 18+
- PostgreSQL 14+

### 1. 레포지토리 클론

```bash
git clone https://github.com/{username}/hyu-course-scheduler.git
cd hyu-course-scheduler
```

### 2. 데이터베이스 생성

```sql
CREATE DATABASE hyu_course_scheduler;
```

### 3. 환경변수 설정 (백엔드)

`backend/src/main/resources/application-local.yml` 파일을 생성합니다.
이 파일은 `.gitignore`에 등록되어 있어 커밋되지 않습니다.

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/hyu_course_scheduler
    username: {DB_유저명}
    password: {DB_비밀번호}

jwt:
  secret: {Base64_인코딩된_시크릿_키}
```

> JWT 시크릿 예시 생성:
> ```bash
> openssl rand -base64 32
> ```

### 4. 백엔드 실행

```bash
cd backend
./gradlew bootRun
```

서버가 `http://localhost:8080`에서 시작됩니다.
첫 실행 시 JPA가 테이블을 자동 생성합니다 (`ddl-auto: update`).

> **강의 데이터 안내**: 이 저장소에는 실제 강의 데이터를 채우는 크롤러가 포함되어 있지 않습니다(한양대 포털 구조에 종속적이라 별도 관리). 클론 직후에는 `courses` 테이블이 비어 있으므로, 직접 SQL로 샘플 데이터를 넣거나 `Course`/`CourseSchedule` 엔티티 구조에 맞춰 데이터를 채워야 화면에서 강의 목록을 확인할 수 있습니다.

### 5. 프론트엔드 실행

```bash
cd frontend
npm install
npm run dev
```

`http://localhost:5173`에서 앱을 확인할 수 있습니다.

### 6. AI 수강 도우미 실행 (선택)

```bash
cd ai
pip install -r requirements.txt
cp .env.example .env   # ANTHROPIC_API_KEY 입력

# 터미널 1: MCP 서버
python -m mcp_server.server

# 터미널 2: 에이전트 서비스
uvicorn agent.main:app --port 8001
```

로그인 후 앱 우측 하단의 🤖 버튼으로 사용합니다. 로그인하지 않은 상태에서는 안내 메시지만 표시됩니다.

### Docker Compose로 한 번에 실행

```bash
export JWT_SECRET=$(openssl rand -base64 32)
export ANTHROPIC_API_KEY=sk-ant-...
docker compose up --build
```

---

## 알려진 제약사항

- **CORS가 로컬 개발 환경(`http://localhost:5173`)으로 고정**되어 있습니다(`SecurityConfig`). 실제 도메인에 배포하려면 환경변수로 분리해 배포 도메인을 허용하도록 수정이 필요합니다.
- **AI 수강 도우미는 서버가 보유한 단일 `ANTHROPIC_API_KEY`를 모든 사용자가 공유**합니다. 사용자별 사용량 제한 없이 다수에게 공개하면 비용이 예상보다 늘어날 수 있습니다.
- 회원가입 시 이메일 도메인 제한이 없어(`RegisterRequest`), 한양대 재학생 여부와 무관하게 누구나 가입할 수 있습니다.
