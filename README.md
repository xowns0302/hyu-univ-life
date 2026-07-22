# HYU 강의 시간표 생성기

한양대학교 포털에서 수집한 약 8,200개의 강의 데이터를 기반으로, 학생이 강의를 검색하고 관심 강의를 바탕으로 충돌 없는 시간표를 자동 생성할 수 있는 수강신청 지원 서비스입니다.

기존 필터 기반 강의 검색과 백트래킹 시간표 생성 기능을 MCP(Model Context Protocol) 기반 AI Agent와 연결해, 사용자가 "금요일은 공강으로 하고 15학점 시간표를 만들어줘"와 같이 자연어로 요청할 수 있도록 구현했습니다.

LLM은 사용자의 요구사항 해석과 Tool 선택을 담당하며, 실제 강의 조합 탐색과 시간 충돌 검증은 서버의 백트래킹 알고리즘이 수행합니다. LLM이 직접 시간표를 임의로 만들지 않는다는 원칙이 이 프로젝트의 핵심 설계입니다.

---

## 프로젝트 배경

기존 시간표 서비스는 대체로 다음과 같은 방식으로 동작합니다.

- 사용자가 단과대, 학과, 학년, 이수구분, 시간대 등의 필터를 하나씩 직접 설정
- 조건에 맞는 강의를 찾은 뒤에도, 시간 충돌 여부를 사용자가 직접 확인하며 조합
- 원하는 조건(공강 요일, 학점 수 등)이 많아질수록 시간표 구성 과정이 복잡해짐

이 문제를 해결하기 위해 기존에 구현되어 있던 강의 검색·시간표 생성 기능을 MCP Tool로 노출하고, LLM이 자연어 요청을 해석해 필요한 Tool을 호출하도록 구성했습니다. 그 결과 사용자는 복잡한 필터를 직접 조작하지 않고도 대화하듯 요청할 수 있습니다.

- "금요일 공강으로 15학점 시간표를 만들어줘"
- "2026년 2학기 컴퓨터소프트웨어학부 4학년 전공을 찾아줘"
- "이 두 강의의 시간과 수강후기를 비교해줘"

---

## Roadmap

현재는 AI 기반 강의 검색과 시간표 생성을 중심으로 구현되어 있습니다.

향후에는 대학생활 전반을 지원하는 통합 플랫폼으로 확장하는 것을 목표로 하고 있습니다.

- [ ] Docker 및 클라우드 배포
- [ ] GitHub Actions 기반 CI/CD 구축
- [ ] AI Agent 운영 환경 고도화
- [ ] 사용자별 AI 사용량 관리 및 Rate Limit 적용
- [ ] 강의 추천 기능 고도화
- [ ] 학사 일정 연동
- [ ] 공모전·동아리·학교 행사 정보 제공
- [ ] 대학생활 AI Assistant로 기능 확장

## 화면

<table>
<tr>
<td width="50%">

**강의 조회**

<img width="100%" alt="강의 조회 화면" src="https://github.com/user-attachments/assets/550df132-dc6a-4bf1-b177-5042b387f914" />

단과대·학과·학년·이수구분·학기 조건으로 강의를 검색하고 목록을 확인합니다.

</td>
<td width="50%">

**AI 수강 도우미**

<img width="100%" alt="AI 수강 도우미 화면" src="https://github.com/user-attachments/assets/a274e632-f5d4-4438-a4b0-69d3c6f7b320" />

자연어로 강의 검색·비교·추천을 요청하고 채팅 형태로 답변을 받습니다.

</td>
</tr>
<tr>
<td width="50%">

**상세한 시간표 요청**

<img width="100%" alt="상세 시간표 요청 화면" src="https://github.com/user-attachments/assets/4328425c-692a-4a70-b0b7-52f8f80cb953" />

공강 요일, 학점 수 등 구체적인 조건을 담아 시간표 생성을 요청하는 대화 예시입니다.

</td>
<td width="50%">

**시간표 조합 생성**

<img width="100%" alt="시간표 조합 생성 화면" src="https://github.com/user-attachments/assets/138a873f-c670-47e6-9932-7eecd45cf97a" />

AI Agent가 `run_timetable_wizard` Tool을 호출해 조건에 맞는 시간표 후보를 생성하는 과정입니다.

</td>
</tr>
<tr>
<td width="50%">

**생성된 시간표**

<img width="100%" alt="생성된 시간표 화면" src="https://github.com/user-attachments/assets/90cfb42a-d0ad-47cc-bd47-63d43f3c9bc1" />

생성된 시간표 후보를 카드 형태로 확인하고, 관심목록에 담아 버전으로 저장합니다.

</td>
<td width="50%">

**시간표 관리 화면**

<img width="100%" alt="시간표 관리 화면" src="https://github.com/user-attachments/assets/afacfef6-8a5f-425a-870c-d80afda166a8" />

저장된 시간표 버전을 그리드로 확인하고, 이름 수정·삭제·비교를 할 수 있습니다.

</td>
</tr>
</table>

---

## 주요 기능

- **강의 조회** — 단과대, 학과, 학년, 이수구분, 학기 등의 조건으로 강의를 검색합니다.
- **관심 목록 및 그룹 관리** — 관심 강의를 저장하고 우선순위 그룹으로 구성해 자동 시간표 생성에 활용합니다.
- **수동 시간표 구성** — 관심 강의를 직접 선택해 시간표를 만들 수 있습니다.
- **시간표 마법사** — 그룹 우선순위와 시간 충돌을 고려해 백트래킹 방식으로 시간표 후보를 생성합니다.
- **시간표 버전 관리** — 생성된 여러 시간표를 저장하고 이름을 지정해 비교할 수 있습니다.
- **강의 상세 및 리뷰** — 시간표 화면을 벗어나지 않고 강의 정보와 수강후기를 확인할 수 있습니다. 리뷰 열람은 로그인한 사용자만 가능합니다.
- **AI 수강 도우미** — 자연어 요청을 분석해 강의 검색, 비교, 추천 및 시간표 생성 Tool을 호출합니다. 로그인한 사용자만 이용할 수 있습니다.

---

## AI 수강 도우미 아키텍처

```
React ChatPanel
   │  SSE
   ▼
FastAPI Agent Service (Claude tool-use loop)
   │  MCP (streamable HTTP)
   ▼
MCP Server (FastMCP)
   │  HTTP
   ▼
Spring Boot REST API
   │
   ▼
PostgreSQL
```

### Agent Service (`ai/agent/`)
- 사용자 요청과 대화 문맥(이력) 관리
- Claude tool-use 루프 실행 — 응답에 `tool_use` 블록이 있으면 MCP Tool을 호출하고, 텍스트면 즉시 스트림으로 전달
- MCP Tool 호출 및 결과를 히스토리에 반영
- 도구 호출 시작/종료, 최종 답변 텍스트를 SSE 이벤트로 프론트엔드에 실시간 전달

### MCP Server (`ai/mcp_server/`)
- 기존 Spring REST API를 5개 MCP Tool로 노출: `search_courses`, `get_course_detail`, `get_filter_options`, `get_reviews`, `run_timetable_wizard`
- Claude Desktop 등 표준 MCP 클라이언트에서도 동일하게 연결해 사용할 수 있습니다.

### Spring Boot Backend
- 강의 검색, 리뷰 조회, 시간표 생성(마법사), 인증, 관심 목록을 담당
- PostgreSQL 접근 및 도메인 로직 처리

---

## 문제 해결 과정 — LLM에게 시간표를 직접 맡기지 않기로 한 이유

### LLM이 직접 시간표를 구성할 때의 한계

검토 과정에서 LLM이 검색된 강의 후보를 보고 직접 시간표를 구성하는 방식도 고려했습니다. 하지만 이 방식은 다음과 같은 문제로 이어질 수 있었습니다.

- 동일 시간대 강의가 함께 포함될 가능성
- 사용자가 지정한 조건(공강 요일 등) 일부가 누락될 가능성
- 강의 수가 늘어날수록 모든 후보 조합과 우선순위를 정확히 탐색하기 어려움
- 모델 응답에 따라 결과가 달라질 수 있어 일관된 검증이 어려움

### 역할 분리

이를 해결하기 위해 책임을 다음과 같이 분리했습니다.

- **LLM** — 자연어 요구사항 해석, 필요한 Tool 선택, 검색 결과 설명
- **MCP Server** — 기존 백엔드 기능을 표준 Tool 인터페이스로 제공
- **백트래킹 알고리즘** — 후보 조합 탐색, 시간 충돌 검증, 그룹 우선순위 계산, 결과 정렬

시스템 프롬프트에도 이 원칙을 절대 규칙으로 명시해, LLM이 `run_timetable_wizard` Tool 없이 임의로 시간표를 만들어 제시하는 것을 금지했습니다. Tool이 실패하면 LLM이 결과를 추측하는 대신, 원인을 요약해 안내하고 인자를 보완해 한 번만 재시도하도록 했습니다.

### 기대 효과

- 시간 충돌 검증을 백트래킹 알고리즘에서 일관되게 수행
- LLM이 임의의 시간표 조합을 직접 생성하지 않도록 해, 환각(Hallucination)이 최종 시간표 결과에 영향을 줄 가능성을 낮춤
- 기존 백트래킹 알고리즘을 MCP Tool로 재사용
- 자연어 해석과 결정적 조합 탐색의 책임을 분리
- 표준 MCP 인터페이스를 통해 다른 MCP 클라이언트에서도 재사용 가능한 구조로 구성

---

## 핵심 설계

### 학기 필터 필수화
- **문제** — 학기를 지정하지 않고 검색하면 여러 학기의 강의가 한 결과에 섞여 나옵니다.
- **설계** — `search_courses` Tool에 `semester` 파라미터를 두고, 시스템 프롬프트에서 학기가 불분명하면 `get_filter_options`로 먼저 확인한 뒤 검색하도록 강제했습니다.
- **효과** — 검색 결과에 다른 학기 강의가 섞여 나오는 문제를 방지합니다.

### 응답 압축
- **문제** — 백엔드 DTO를 그대로 LLM에 전달하면 잔여석처럼 판단에 불필요한 필드까지 포함되어 토큰 사용량이 늘어납니다.
- **설계** — 불필요한 필드를 제거하고, 시간표를 `"월 09:00-10:30"` 형태의 문자열로 직렬화해 응답을 압축했습니다.
- **효과** — 입력 토큰 사용량과 응답 복잡도를 줄였습니다.

### 구조화된 오류와 실패 경로
- **문제** — 단순 500 오류만 반환하면 모델이 오류의 성격(재시도 가능한지, 불가능한지)을 판단할 근거가 없습니다.
- **설계** — 백엔드 오류를 `{error, detail}` 형태로 반환합니다. 시스템 프롬프트는 Tool 실패 시 원인을 한 줄로 요약해 알리고, 인자를 보완해 최대 1회 재시도한 뒤, 그래도 실패하면 사용자에게 상황을 알리고 멈추도록 지시합니다. 또한 시간표 조합은 `run_timetable_wizard` Tool 없이는 LLM이 임의로 만들지 않도록 절대 규칙으로 금지합니다. Agent 루프 자체도 Tool 호출을 12회로 제한해, 한도를 넘으면 재시도 대신 "요청을 나눠서 다시 시도해 달라"는 에러를 반환하고 종료합니다.
- **효과** — Tool이 실패하거나 신뢰할 수 있는 결과가 없는 상황에서 LLM이 결과를 추측하지 않고, 실패를 있는 그대로 사용자에게 전달합니다.

### 조합 탐색은 서버에서 수행
- **문제** — LLM이 직접 조합을 구성하면 시간 충돌 여부를 일관되게 검증할 수 없습니다.
- **설계** — 시간표 조합 생성과 충돌 검증은 기존 백트래킹 알고리즘(`run_timetable_wizard`)이 전담하고, LLM은 요구사항 해석과 Tool 사용까지만 담당합니다.
- **효과** — 결정적 검증(알고리즘)과 자연어 처리(LLM)의 책임이 분리되어, 시간 충돌과 우선순위 조건을 서버 알고리즘에서 일관되게 검증할 수 있습니다.

### Tool 호출 한도
- **문제** — 모델이 같은 Tool을 반복 호출하며 무한 루프에 빠지거나 비용이 과도하게 늘어날 수 있습니다.
- **설계** — Agent의 tool-use 루프를 최대 12회로 제한했습니다.
- **효과** — 한도를 초과하면 루프를 즉시 종료하고, "도구 호출 한도를 초과했습니다. 요청을 나눠서 다시 시도해 주세요"라는 에러를 반환해 무한 루프와 비용 폭주를 방지합니다.

---

## 기술 스택

| 구분 | 기술 |
|---|---|
| **AI Layer** | **Python 3.12, MCP (Model Context Protocol), Anthropic Claude API, FastAPI** |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Zustand, @dnd-kit |
| Backend | Spring Boot 3.2, Spring Security, Spring Data JPA |
| Database | PostgreSQL |
| 인증 | JWT (HMAC-SHA256) |
| 배포 | Docker Compose |
| 폰트 | Pretendard |

---

## 시간표 마법사 알고리즘

백트래킹 기반으로 동작합니다.

1. **필수 강의 배치** — 반드시 포함할 강의를 먼저 배치하고, 필수 강의 간 충돌이 있으면 즉시 에러를 반환합니다.
2. **우선순위 그룹 탐색** — 우선순위가 높은 그룹부터 순서대로 후보를 탐색합니다.
3. **충돌 검사** — 현재까지 선택된 강의와 충돌하지 않는 강의를 그룹 내에서 선택합니다.
4. **그룹 스킵** — 그룹 내 모든 후보가 충돌하면 해당 그룹을 건너뜁니다 (낮은 우선순위 그룹의 스킵을 선호).
5. **결과 정렬** — 완성된 후보들을 다음 기준으로 정렬합니다: 포함 그룹 수 → 스킵된 그룹의 우선순위 합 → 총 학점 → 공강 시간.

---

## 프로젝트 구조

```
hyu-univ-life/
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

### Spring Boot 백엔드 (`/api/**`)

| Method | Endpoint | 설명 |
|---|---|---|
| POST | `/api/auth/register` | 회원가입 |
| POST | `/api/auth/login` | 로그인 |
| GET | `/api/courses` | 강의 목록 조회 (검색어/단과대/학과/학년/이수구분/학기 필터, 페이징) |
| GET | `/api/courses/filters` | 필터 옵션 조회 (단과대, 학과, 학기 등) |
| GET | `/api/courses/{id}` | 강의 상세 조회 |
| GET | `/api/courses/{courseId}/reviews` | 강의 리뷰 목록 조회 |
| POST | `/api/reviews` | 리뷰 작성 |
| GET | `/api/basket` | 관심 목록 조회 |
| POST | `/api/basket` | 관심 목록 추가 |
| PATCH | `/api/basket/reorder` | 관심 목록 순서 변경 |
| DELETE | `/api/basket/{courseId}` | 관심 목록에서 제거 |
| POST | `/api/timetable/wizard` | 시간표 마법사 (백트래킹 자동 생성) |
| POST | `/api/timetable/generate` | 관심 목록 우선순위 기반 시간표 생성 (마법사 이전 방식, 현재 프론트엔드는 사용하지 않음) |

### 에이전트 서비스 (`ai/agent/`, 별도 FastAPI 서버)

| Method | Endpoint | 설명 |
|---|---|---|
| POST | `/agent/chat` | 대화 이력을 받아 SSE로 에이전트 이벤트(Tool 호출, 텍스트, 시간표 결과)를 스트리밍 |
| GET | `/agent/health` | 헬스체크 (`ANTHROPIC_API_KEY` 설정 여부 포함) |

---

## 시작하기

> **강의 데이터 안내**: 이 저장소에는 실제 강의 데이터를 채우는 크롤러가 포함되어 있지 않습니다(한양대 포털 구조에 종속적이라 별도 관리). 클론 직후에는 `courses` 테이블이 비어 있으므로, 직접 SQL로 샘플 데이터를 넣거나 `Course`/`CourseSchedule` 엔티티 구조에 맞춰 데이터를 채워야 화면에서 강의 목록을 확인할 수 있습니다. 데이터 없이 실행하면 검색 결과가 0건인 것이 정상이며 오류가 아닙니다.

### 사전 준비

- Java 17
- Node.js 18+
- PostgreSQL 14+

### 1. 레포지토리 클론

```bash
git clone https://github.com/xowns0302/hyu-univ-life.git
cd hyu-univ-life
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

- **CORS 설정** — 현재 localhost 개발 주소(`http://localhost:5173`)로 고정되어 있으며(`SecurityConfig`), 배포 시 허용 도메인을 환경변수로 분리해야 합니다.
- **AI API 사용량 관리** — 서버가 보유한 단일 `ANTHROPIC_API_KEY`를 모든 사용자가 공유하므로, 공개 서비스 전 사용자별 rate limit 및 사용량 추적이 필요합니다.
- **회원 검증** — 회원가입 시 이메일 도메인 제한이 없어(`RegisterRequest`), 한양대 재학생 여부와 무관하게 누구나 가입할 수 있습니다. 실제 재학생 인증 절차가 필요합니다.
