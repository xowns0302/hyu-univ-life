# HYU 강의 시간표 생성기

한양대학교 수강신청을 돕는 강의 조회 및 시간표 자동 생성 서비스입니다.

강의를 검색해 관심 목록에 담고, 그룹으로 묶어 **시간표 마법사**를 실행하면 충돌 없는 최적 시간표 조합을 자동으로 추천해줍니다.

---

## 주요 기능

- **강의 조회** — 단과대, 학과, 학년, 이수구분, 학기 등 다양한 조건으로 필터링
- **관심 목록** — 강의를 담고 드래그&드롭으로 순서 조정, 그룹으로 묶기
- **수동 시간표** — 관심 목록에서 강의를 직접 선택해 시간표 구성
- **시간표 마법사** — 그룹 우선순위 기반 백트래킹 알고리즘으로 최적 조합 자동 생성
- **버전 관리** — 마법사에서 생성된 여러 시간표를 버전으로 저장하고 비교
- **강의 리뷰** — 수강 후기 작성 및 통계 확인 (만족도, 난이도, 출결 방식 등)

---

## 기술 스택

| 구분 | 기술 |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Zustand, @dnd-kit |
| Backend | Spring Boot 3.2, Spring Security, Spring Data JPA |
| Database | PostgreSQL |
| 인증 | JWT (HMAC-SHA256) |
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

### 5. 프론트엔드 실행

```bash
cd frontend
npm install
npm run dev
```

`http://localhost:5173`에서 앱을 확인할 수 있습니다.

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
└── frontend/
    └── src/
        ├── pages/          # 페이지 컴포넌트 (Home, Timetable, CourseDetail)
        ├── components/     # 공통 UI 컴포넌트
        ├── api/            # Axios API 클라이언트
        ├── store/          # Zustand 전역 상태
        └── types/          # TypeScript 타입 정의
```

---

## 주요 API

| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/courses` | 강의 목록 조회 (필터링, 페이징) |
| GET | `/api/courses/filters` | 필터 옵션 조회 (단과대, 학과 등) |
| GET | `/api/courses/{id}` | 강의 상세 조회 |
| POST | `/api/auth/register` | 회원가입 |
| POST | `/api/auth/login` | 로그인 |
| GET | `/api/basket` | 관심 목록 조회 |
| POST | `/api/basket` | 관심 목록 추가 |
| POST | `/api/timetable/wizard` | 시간표 마법사 (자동 생성) |
| POST | `/api/reviews` | 리뷰 작성 |

---

## 시간표 마법사 알고리즘

백트래킹 기반으로 동작합니다.

1. **필수 강의** — 반드시 포함, 필수 강의 간 충돌 시 즉시 에러 반환
2. **우선순위 그룹** — 그룹 순서대로 탐색, 그룹 내 강의들 중 충돌 없는 것 선택
3. **그룹 스킵** — 모든 후보가 충돌하면 해당 그룹 스킵 (낮은 우선순위 그룹 스킵 선호)
4. **정렬 기준** — 포함 그룹 수 → 스킵된 그룹의 우선순위 합 → 총 학점 → 공강 시간
