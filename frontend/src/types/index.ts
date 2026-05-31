export interface CourseSchedule {
  day: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI'
  startTime: string
  endTime: string
}

export interface Course {
  id: string
  code: string
  classNo: string
  name: string
  professor: string
  section: string
  credits: number
  college: string
  department: string
  grade: string
  semester: string
  courseType: string
  teachingMethod: string
  classroom: string
  capacity: string
  description: string
  schedules: CourseSchedule[]
  avgSatisfaction: number | null
  reviewCount: number
}

export interface ReviewStats {
  totalReviews: number
  avgSatisfaction: number
  avgDifficulty: number
  avgAchievement: number
  avgTeachingQuality: number
  recommendedCount: number
  notRecommendedCount: number
  attendancePatternDist: Record<string, number>
  workloadDist: Record<string, number>
  assignmentAmountDist: Record<string, number>
  expectedGradeDist: Record<string, number>
}

export interface CourseDetail extends Course {
  nameOld: string
  lectureHours: number | null
  labHours: number | null
  managingDept: string
  unit: string
  area: string
  degree: string
  classType: string
  engineeringCert: string
  restriction: string
  competency: string
  stats: ReviewStats
}

export interface Review {
  id: string
  username: string
  courseId: string
  reviewText: string
  satisfaction: number
  expectedGrade: string
  attendancePattern: string
  workload: string
  difficulty: number
  achievement: number
  teachingQuality: number
  assignmentAmount: string
  recommended: boolean
  createdAt: string
}

export interface ReviewCreatePayload {
  courseId: string
  reviewText: string
  satisfaction: number
  expectedGrade: string
  attendancePattern: string
  workload: string
  difficulty: number
  achievement: number
  teachingQuality: number
  assignmentAmount: string
  recommended: boolean
}

export interface BasketItem {
  id: string
  course: Course
  priorityOrder: number
}

export interface TimetableResult {
  scheduled: Array<{ priorityOrder: number; course: Course }>
  excluded: Array<{ priorityOrder: number; course: Course; conflictWith: string; conflictCourseId: string | null }>
}

export interface WizardGroupResultItem {
  groupIndex: number
  selectedCourse: Course | null
  included: boolean
}

export interface WizardTimetable {
  id: string
  mandatory: Course[]
  groupResults: WizardGroupResultItem[]
  totalCredits: number
  idleMinutes: number
  groupsIncluded: number
  totalGroups: number
}

export interface WizardGenerateResponse {
  timetables: WizardTimetable[]
  error: string | null
}

export interface TimetableVersion {
  id: string
  name: string
  courses: Course[]
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

export interface AuthResponse {
  token: string
  tokenType: string
  userId: string
  username: string
  email: string
}

// 한글 레이블 상수
export const ATTENDANCE_LABELS: Record<string, string> = {
  OFFLINE_CHECKIN: '오프라인 출석체크',
  NAME_CALLING: '이름 호명',
  QR_APP: 'QR/앱 출석',
  ONLINE_SELF: '온라인 자율',
  NONE: '출석 없음',
}

export const WORKLOAD_LABELS: Record<string, string> = {
  VERY_HEAVY: '매우 많음',
  HEAVY: '많음',
  MODERATE: '보통',
  LIGHT: '적음',
  VERY_LIGHT: '매우 적음',
}

export const ASSIGNMENT_LABELS: Record<string, string> = {
  VERY_HEAVY: '매우 많음',
  HEAVY: '많음',
  MODERATE: '보통',
  LIGHT: '적음',
  NONE: '없음',
}

export const GRADE_LABELS: Record<string, string> = {
  A_PLUS: 'A+',
  A_ZERO: 'A0',
  B_PLUS: 'B+',
  B_ZERO: 'B0',
  C_PLUS: 'C+',
  C_ZERO: 'C0',
  D: 'D',
  F: 'F',
}

export const DAY_LABELS: Record<string, string> = {
  MON: '월',
  TUE: '화',
  WED: '수',
  THU: '목',
  FRI: '금',
}
