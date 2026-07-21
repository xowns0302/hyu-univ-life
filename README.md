# HYU 강의 시간표 생성기

한양대학교 수강신청을 돕는 강의 조회 및 시간표 자동 생성 서비스입니다.

강의를 검색해 관심 목록에 담고, 그룹으로 묶어 **시간표 마법사**를 실행하면 충돌 없는 최적 시간표 조합을 자동으로 추천해줍니다. 시간표에 담긴 강의는 그 자리에서 바로 상세 정보와 수강후기를 확인할 수 있고, 자연어로 대화하는 **AI 수강 도우미**를 통해 조건에 맞는 시간표를 대신 짜달라고 요청할 수도 있습니다.

---
# 화면
<img width="1287" height="765" alt="image" src="https://github.com/user-attachments/assets/550df132-dc6a-4bf1-b177-5042b387f914" />
조회화면
<img width="1282" height="765" alt="image" src="https://github.com/user-attachments/assets/a274e632-f5d4-4438-a4b0-69d3c6f7b320" />
ai 시간표 도우미
<img width="1287" height="761" alt="image" src="https://github.com/user-attachments/assets/4328425c-692a-4a70-b0b7-52f8f80cb953" />
상세 시간표 요청
<img width="1285" height="764" alt="image" src="https://github.com/user-attachments/assets/138a873f-c670-47e6-9932-7eecd45cf97a" />
시간표 조합 생성
<img width="1282" height="763" alt="image" src="https://github.com/user-attachments/assets/90cfb42a-d0ad-47cc-bd47-63d43f3c9bc1" />
시간표 생성
<img width="1335" height="824" alt="image" src="https://github.com/user-attachments/assets/afacfef6-8a5f-425a-870c-d80afda166a8" />
시간표 화면

## 주요 기능

- **강의 조회** — 단과대, 학과, 학년, 이수구분, 학기 등 다양한 조건으로 필터링. 학기(예: `2026-1`, `2026-2`)별로 강의가 구분되어 관리됩니다.
- **관심 목록** — 강의를 담고 드래그&드롭으로 순서 조정, 그룹으로 묶기
- **수동 시간표** — 관심 목록에서 강의를 직접 선택해 시간표 구성. 강의실/시간이 미지정인 강의(계절학기, 원격 강의 등)는 그리드 대신 시간표 하단에 별도로 표시됩니다.
- **강의 상세 팝업** — 시간표에 배정된 강의에 마우스를 올리면 나타나는 돋보기 아이콘을 눌러, 페이지 이동 없이 강의 상세 정보와 수강후기를 바로 확인할 수 있습니다.
- **시간표 마법사** — 그룹 우선순위 기반 백트래킹 알고리즘으로 최적 조합 자동 생성
- **버전 관리** — 마법사에서 생성된 여러 시간표를 버전으로 저장하고 비교. 탭을 더블클릭해 이름을 바꾸거나, 마우스를 올려 나타나는 × 버튼으로 바로 삭제할 수 있습니다(단, 최소 1개의 버전은 항상 남아있어야 합니다).
- **강의 리뷰** — 수강 후기 작성 및 통계 확인 (만족도, 난이도, 출결 방식 등). 리뷰 열람은 로그인한 사용자만 가능합니다.
- **AI 수강 도우미** — 자연어로 강의 검색·비교·추천·시간표 생성 ("금공강으로 15학점 짜줘", "2학기 컴퓨터소프트웨어 4학년 전공 뭐 있어?"). 로그인한 사용자만 이용할 수 있습니다.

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

## 시작하기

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

## AI 수강 도우미 아키텍처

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

### 설계 결정

- **학기 필터 필수화** — `search_courses`에 `semester` 파라미터를 두고, 시스템 프롬프트에서 항상 학기를
  확인(불명확하면 `get_filter_options`로 확인)한 뒤 검색하도록 강제해 여러 학기 강의가 섞여 나오는 것을 방지합니다.
- **응답 압축** — 도구 응답에서 LLM에 불필요한 필드를 제거하고 시간표를 `"월 09:00-10:30"` 형태로
  직렬화해 토큰 사용량을 줄였습니다.
- **구조화된 에러** — 백엔드 오류를 `{error, detail}` 형태로 반환해 모델이 재시도/조건 완화 등
  복구 전략을 스스로 선택할 수 있게 했습니다.
- **조합 탐색은 서버에서** — 시간표 조합은 LLM이 아닌 기존 백트래킹 알고리즘(`run_timetable_wizard`)이
  수행합니다. LLM은 요구사항 해석과 후보 선정만 담당해 환각으로 인한 시간 충돌을 방지합니다.
- **호출 한도 가드** — 도구 루프는 최대 12회로 제한해 무한 루프와 비용 폭주를 방지합니다.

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

## 알려진 제약사항

- **CORS가 로컬 개발 환경(`http://localhost:5173`)으로 고정**되어 있습니다(`SecurityConfig`). 실제 도메인에 배포하려면 환경변수로 분리해 배포 도메인을 허용하도록 수정이 필요합니다.
- **AI 수강 도우미는 서버가 보유한 단일 `ANTHROPIC_API_KEY`를 모든 사용자가 공유**합니다. 사용자별 사용량 제한 없이 다수에게 공개하면 비용이 예상보다 늘어날 수 있습니다.
- 회원가입 시 이메일 도메인 제한이 없어(`RegisterRequest`), 한양대 재학생 여부와 무관하게 누구나 가입할 수 있습니다.
