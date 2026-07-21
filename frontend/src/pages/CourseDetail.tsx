import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { CourseDetail as CourseDetailType, Review, PageResponse } from '../types'
import { DAY_LABELS } from '../types'
import { coursesApi } from '../api/courses'
import { reviewsApi } from '../api/reviews'
import { basketApi } from '../api/basket'
import { useAuthStore } from '../store/useAuthStore'
import { useBasketStore } from '../store/useBasketStore'
import ReviewStats from '../components/ReviewStats'
import ReviewCard from '../components/ReviewCard'
import ReviewFormModal from '../components/ReviewFormModal'
import AuthModal from '../components/AuthModal'
import StarRating from '../components/StarRating'
import LoginGate from '../components/LoginGate'

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm text-gray-800 font-medium mt-0.5">{value}</p>
    </div>
  )
}

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { isLoggedIn, setAuth } = useAuthStore()
  const { isInBasket, addItem, removeItem } = useBasketStore()

  const [course, setCourse] = useState<CourseDetailType | null>(null)
  const [reviews, setReviews] = useState<PageResponse<Review> | null>(null)
  const [loading, setLoading] = useState(true)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const [showAllInfo, setShowAllInfo] = useState(false)

  const fetchCourse = useCallback(async () => {
    if (!id) return
    try {
      const [c, r] = await Promise.all([
        coursesApi.getById(id),
        reviewsApi.getByCourse(id),
      ])
      setCourse(c)
      setReviews(r)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { fetchCourse() }, [fetchCourse])

  const handleBasket = async () => {
    if (!isLoggedIn()) { setShowAuth(true); return }
    if (!course) return
    try {
      if (isInBasket(course.id)) {
        await basketApi.remove(course.id)
        removeItem(course.id)
      } else {
        const item = await basketApi.add(course.id)
        addItem(item)
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg || '오류가 발생했습니다.')
    }
  }

  const handleWriteReview = () => {
    if (!isLoggedIn()) { setShowAuth(true); return }
    setShowReviewForm(true)
  }

  if (loading) return <div className="text-center py-20 text-gray-400">불러오는 중...</div>
  if (!course) return <div className="text-center py-20 text-gray-400">강의를 찾을 수 없습니다.</div>

  const inBasket = isInBasket(course.id)
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 뒤로 가기 */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        강의 목록으로
      </button>

      {/* 강의 정보 헤더 */}
      <div className="card">
        <div className="flex justify-between items-start flex-wrap gap-4">
          {/* 과목명 + 뱃지 */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {course.semester && <span className="badge bg-blue-50 text-blue-600 border border-blue-100">{course.semester}</span>}
              {course.college && <span className="badge bg-indigo-100 text-indigo-700">{course.college}</span>}
              {course.grade && <span className="badge bg-amber-50 text-amber-600 border border-amber-100">{course.grade}학년</span>}
              {course.courseType && <span className="badge bg-gray-100 text-gray-600">{course.courseType}</span>}
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{course.name}</h1>
            {course.nameOld && <p className="text-sm text-gray-400 mt-0.5">(구) {course.nameOld}</p>}
            {course.stats.totalReviews > 0 && (
              <div className="flex items-center gap-2 mt-2">
                <StarRating value={Math.round(course.stats.avgSatisfaction)} />
                <span className="text-sm text-gray-500">{course.stats.avgSatisfaction.toFixed(1)} ({course.stats.totalReviews}개 리뷰)</span>
              </div>
            )}
          </div>

          {/* 버튼 */}
          <div className="flex flex-col gap-2 flex-shrink-0">
            <button
              onClick={handleBasket}
              className={`px-5 py-2.5 rounded-xl font-medium transition-colors ${
                inBasket ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-100 text-gray-700 hover:bg-blue-50 hover:text-blue-600'
              }`}
            >
              {inBasket ? '✓ 바구니에 담김' : '수강바구니 담기'}
            </button>
            <button onClick={handleWriteReview} className="btn-secondary text-sm text-center">리뷰 작성</button>
          </div>
        </div>

        {/* 기본 정보 그리드 */}
        <div className="mt-4 pt-4 border-t border-gray-100">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm">
            <InfoRow label="개설학기" value={course.semester} />
            <InfoRow label="단과대" value={course.college} />
            <InfoRow label="개설학과" value={course.department} />
            <InfoRow label="담당교수" value={course.professor ? `${course.professor} 교수` : null} />
            <InfoRow label="학수번호" value={course.code} />
            <InfoRow label="수업번호" value={course.classNo} />
            <InfoRow label="학년" value={course.grade ? `${course.grade}학년` : null} />
            <InfoRow label="이수구분" value={course.courseType} />
            <InfoRow label="이수단위" value={course.unit} />
            <InfoRow label="학점" value={course.credits ? `${course.credits}학점` : null} />
            {course.schedules.length > 0 && (
              <div className="col-span-2 sm:col-span-3">
                <p className="text-gray-400 text-xs mb-0.5">수업 일정</p>
                <div className="flex flex-wrap gap-2">
                  {course.schedules.map((s, i) => (
                    <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-lg">
                      {DAY_LABELS[s.day]} {s.startTime} ~ {s.endTime}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* i 버튼 */}
          <div className="flex justify-end mt-3">
            <button
              onClick={() => setShowAllInfo(true)}
              title="전체 과목 정보 보기"
              className="w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-400 hover:text-gray-600 text-xs font-bold flex items-center justify-center transition-colors"
            >
              i
            </button>
          </div>
        </div>

        {course.description && (
          <p className="text-gray-600 mt-3 pt-3 border-t border-gray-100 text-sm">{course.description}</p>
        )}
      </div>

      {/* 전체 상세정보 모달 */}
      {showAllInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowAllInfo(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
              <h2 className="font-bold text-gray-900">{course.name} — 전체 정보</h2>
              <button onClick={() => setShowAllInfo(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>
            <div className="overflow-y-auto px-5 py-4">
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {[
                  { label: '개설학기',   value: course.semester },
                  { label: '학년',       value: course.grade ? `${course.grade}학년` : null },
                  { label: '학수번호',   value: course.code },
                  { label: '수업번호',   value: course.classNo },
                  { label: '담당교수',   value: course.professor },
                  { label: '분반',       value: course.section },
                  { label: '학점',       value: course.credits ? `${course.credits}학점` : null },
                  { label: '강의시수',   value: course.lectureHours != null ? `${course.lectureHours}시간` : null },
                  { label: '실습시수',   value: course.labHours != null ? `${course.labHours}시간` : null },
                  { label: '단과대',     value: course.college },
                  { label: '개설학과',   value: course.department },
                  { label: '관장학과',   value: course.managingDept },
                  { label: '이수구분',   value: course.courseType },
                  { label: '이수단위',   value: course.unit },
                  { label: '영역',       value: course.area },
                  { label: '학위과정',   value: course.degree },
                  { label: '강좌유형',   value: course.classType },
                  { label: '수업형태',   value: course.teachingMethod },
                  { label: '수강/정원',  value: course.capacity },
                  { label: '강의실',     value: course.classroom },
                  { label: '공학인증',   value: course.engineeringCert },
                  { label: '이수제한',   value: course.restriction },
                  { label: '6C핵심역량', value: course.competency },
                  { label: '(구)과목명', value: course.nameOld },
                ].filter(item => item.value).map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-xs text-gray-400">{label}</p>
                    <p className="text-sm text-gray-800 font-medium mt-0.5">{value}</p>
                  </div>
                ))}
              </div>
              {course.schedules.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-xs text-gray-400 mb-2">수업 일정</p>
                  <div className="flex flex-wrap gap-2">
                    {course.schedules.map((s, i) => (
                      <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg">
                        {DAY_LABELS[s.day]} {s.startTime} ~ {s.endTime}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {course.description && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-xs text-gray-400 mb-1">과목 설명</p>
                  <p className="text-sm text-gray-700">{course.description}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!isLoggedIn() ? (
        <div className="card">
          <h2 className="text-lg font-bold text-gray-900 mb-1">수강후기</h2>
          <LoginGate onLogin={() => setShowAuth(true)} />
        </div>
      ) : (
        <>
          {/* 리뷰 통계 */}
          <div className="card">
            <h2 className="text-lg font-bold text-gray-900 mb-4">수강후기 통계</h2>
            <ReviewStats stats={course.stats} />
          </div>

          {/* 리뷰 목록 */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-900">
                수강후기 <span className="text-gray-400 font-normal text-base">({reviews?.totalElements ?? 0}개)</span>
              </h2>
              <button onClick={handleWriteReview} className="btn-primary text-sm py-2">
                리뷰 작성
              </button>
            </div>

            {reviews?.content.length === 0 ? (
              <div className="card text-center text-gray-400 py-10">
                아직 작성된 리뷰가 없습니다. 첫 번째 리뷰를 작성해보세요!
              </div>
            ) : (
              <div className="space-y-4">
                {reviews?.content.map((r) => <ReviewCard key={r.id} review={r} />)}
              </div>
            )}
          </div>
        </>
      )}

      {showReviewForm && (
        <ReviewFormModal
          courseId={course.id}
          courseName={course.name}
          onClose={() => setShowReviewForm(false)}
          onSuccess={fetchCourse}
        />
      )}

      {showAuth && (
        <AuthModal onClose={() => setShowAuth(false)} onSuccess={(auth) => { setAuth(auth); setShowAuth(false) }} />
      )}
    </div>
  )
}
