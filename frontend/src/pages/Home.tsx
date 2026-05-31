import { useEffect, useState } from 'react'
import type { Course, PageResponse } from '../types'
import { coursesApi, type FilterOptions } from '../api/courses'
import { basketApi } from '../api/basket'
import { useAuthStore } from '../store/useAuthStore'
import { useBasketStore } from '../store/useBasketStore'
import CourseCard from '../components/CourseCard'
import AuthModal from '../components/AuthModal'

const CREDITS_OPTIONS = [1, 2, 3]

function semesterLabel(s: string): string {
  const map: Record<string, string> = { '1': '1학기', '2': '2학기', 'summer': '여름학기', 'winter': '겨울학기' }
  const [year, term] = s.split('-')
  return `${year}년 ${map[term] ?? term}`
}

interface CommittedSearch {
  search: string
  college: string
  department: string
  credits: number | ''
  courseType: string
  grade: string
  teachingMethod: string
  semester: string
  page: number
}

export default function Home() {
  const { isLoggedIn, setAuth } = useAuthStore()
  const setBasketItems = useBasketStore((s) => s.setItems)

  const [data, setData] = useState<PageResponse<Course> | null>(null)
  const [filters, setFilters] = useState<FilterOptions | null>(null)
  const [loading, setLoading] = useState(false)
  const [showAuth, setShowAuth] = useState(false)

  // 폼 draft 상태 (입력 중인 값)
  const [search, setSearch] = useState('')
  const [college, setCollege] = useState('')
  const [department, setDepartment] = useState('')
  const [credits, setCredits] = useState<number | ''>('')
  const [courseType, setCourseType] = useState('')
  const [grade, setGrade] = useState('')
  const [teachingMethod, setTeachingMethod] = useState('')
  const [semester, setSemester] = useState('')

  // committed 상태: null이면 아직 검색 안 함
  const [committed, setCommitted] = useState<CommittedSearch | null>(null)

  useEffect(() => {
    coursesApi.getFilterOptions().then(setFilters).catch(() => {})
  }, [])

  useEffect(() => {
    if (!isLoggedIn()) return
    basketApi.getAll().then(setBasketItems).catch(() => {})
  }, [isLoggedIn, setBasketItems])

  // committed가 바뀔 때만 fetch
  useEffect(() => {
    if (!committed) return
    setLoading(true)
    coursesApi.getAll({
      search: committed.search || undefined,
      college: committed.college || undefined,
      department: committed.department || undefined,
      credits: committed.credits !== '' ? committed.credits : undefined,
      courseType: committed.courseType || undefined,
      grade: committed.grade || undefined,
      teachingMethod: committed.teachingMethod || undefined,
      semester: committed.semester || undefined,
      page: committed.page,
      size: 12,
    }).then(setData).finally(() => setLoading(false))
  }, [committed])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setCommitted({ search, college, department, credits, courseType, grade, teachingMethod, semester, page: 0 })
  }

  const handlePageChange = (newPage: number) => {
    setCommitted((prev) => prev ? { ...prev, page: newPage } : null)
  }

  const resetFilters = () => {
    setSearch(''); setCollege(''); setDepartment(''); setCredits('')
    setCourseType(''); setGrade(''); setTeachingMethod(''); setSemester('')
    setCommitted(null)
    setData(null)
  }

  const page = committed?.page ?? 0
  const hasFilter = search || college || department || credits !== '' || courseType || grade || teachingMethod || semester

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">강의 목록</h1>

        <form onSubmit={handleSearch} className="space-y-3">
          {/* 검색어 */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              className="input pl-9 w-full"
              placeholder="강의명, 교수명, 학수번호, 수업번호 검색"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* 필터 행 */}
          <div className="flex flex-wrap gap-2">
            {/* 단과대 */}
            <select
              className="select flex-1 min-w-36"
              value={college}
              onChange={(e) => { setCollege(e.target.value); setDepartment('') }}
            >
              <option value="">전체 단과대</option>
              {filters && Object.keys(filters.collegeMap).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            {/* 학과 */}
            <select
              className="select flex-1 min-w-36"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              disabled={!college}
            >
              <option value="">{college ? '전체 학과' : '단과대 선택 후 이용'}</option>
              {(college ? (filters?.collegeMap[college] ?? []) : []).map((d) => <option key={d} value={d}>{d}</option>)}
            </select>

            {/* 이수구분 */}
            <select
              className="select flex-1 min-w-36"
              value={courseType}
              onChange={(e) => setCourseType(e.target.value)}
            >
              <option value="">전체 이수구분</option>
              {filters?.courseTypes.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>

            {/* 학년 */}
            <select
              className="select w-28"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
            >
              <option value="">전체 학년</option>
              {filters?.grades.map((g) => <option key={g} value={g}>{g}학년</option>)}
            </select>

            {/* 학점 */}
            <select
              className="select w-24"
              value={credits}
              onChange={(e) => setCredits(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">전체 학점</option>
              {CREDITS_OPTIONS.map((c) => <option key={c} value={c}>{c}학점</option>)}
            </select>

            {/* 학기 */}
            <select
              className="select flex-1 min-w-36"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              <option value="">전체 학기</option>
              {filters?.semesters.map((s) => (
                <option key={s} value={s}>{semesterLabel(s)}</option>
              ))}
            </select>

            {/* 수업형태 */}
            <select
              className="select w-28"
              value={teachingMethod}
              onChange={(e) => setTeachingMethod(e.target.value)}
            >
              <option value="">전체 형태</option>
              {filters?.teachingMethods.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>

            <button type="submit" className="btn-primary px-6">조회</button>
            {hasFilter && (
              <button type="button" onClick={resetFilters} className="btn-secondary px-4 text-sm">
                초기화
              </button>
            )}
          </div>
        </form>
      </div>

      {/* 결과 영역 */}
      {!committed && !loading ? (
        <div className="text-center py-20 text-gray-400">
          <svg className="w-12 h-12 mx-auto mb-3 opacity-25" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p className="text-sm">조건을 선택하고 <span className="font-medium text-gray-600">조회</span>를 눌러주세요</p>
        </div>
      ) : loading ? (
        <div className="text-center py-16 text-gray-400">불러오는 중...</div>
      ) : data?.content.length === 0 ? (
        <div className="text-center py-16 text-gray-400">검색 결과가 없습니다.</div>
      ) : (
        <>
          <div className="text-sm text-gray-500 mb-4">
            총 <span className="font-medium text-gray-700">{data?.totalElements ?? 0}</span>개 강의
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {data?.content.map((course) => (
              <CourseCard key={course.id} course={course} onLoginRequired={() => setShowAuth(true)} />
            ))}
          </div>

          {data && data.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 0}
                className="btn-secondary px-3 py-2 text-sm disabled:opacity-40"
              >
                이전
              </button>
              {Array.from({ length: Math.min(data.totalPages, 10) }, (_, i) => (
                <button
                  key={i}
                  onClick={() => handlePageChange(i)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${page === i ? 'bg-blue-600 text-white' : 'btn-secondary'}`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={data.last}
                className="btn-secondary px-3 py-2 text-sm disabled:opacity-40"
              >
                다음
              </button>
            </div>
          )}
        </>
      )}

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onSuccess={(auth) => { setAuth(auth); setShowAuth(false) }} />}
    </div>
  )
}
