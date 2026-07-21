import { useEffect, useState, useCallback } from 'react'
import type { CourseDetail as CourseDetailType, Review, PageResponse } from '../types'
import { DAY_LABELS } from '../types'
import { coursesApi } from '../api/courses'
import { reviewsApi } from '../api/reviews'
import { basketApi } from '../api/basket'
import { useAuthStore } from '../store/useAuthStore'
import { useBasketStore } from '../store/useBasketStore'
import ReviewStats from './ReviewStats'
import ReviewCard from './ReviewCard'
import ReviewFormModal from './ReviewFormModal'
import AuthModal from './AuthModal'
import StarRating from './StarRating'
import LoginGate from './LoginGate'

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm text-gray-800 font-medium mt-0.5">{value}</p>
    </div>
  )
}

interface Props {
  courseId: string
  onClose: () => void
}

/** 시간표 그리드에서 강의 블록의 돋보기 아이콘을 눌렀을 때 뜨는 강의 상세 팝업. */
export default function CourseDetailModal({ courseId, onClose }: Props) {
  const { isLoggedIn, setAuth } = useAuthStore()
  const { isInBasket, addItem, removeItem } = useBasketStore()

  const [course, setCourse] = useState<CourseDetailType | null>(null)
  const [reviews, setReviews] = useState<PageResponse<Review> | null>(null)
  const [loading, setLoading] = useState(true)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [showAuth, setShowAuth] = useState(false)

  const fetchCourse = useCallback(async () => {
    try {
      const [c, r] = await Promise.all([
        coursesApi.getById(courseId),
        reviewsApi.getByCourse(courseId),
      ])
      setCourse(c)
      setReviews(r)
    } finally {
      setLoading(false)
    }
  }, [courseId])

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

  const inBasket = course ? isInBasket(course.id) : false

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <h2 className="font-bold text-gray-900">강의 상세</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>

        <div className="overflow-y-auto px-5 py-5 space-y-6">
          {loading ? (
            <div className="text-center py-20 text-gray-400">불러오는 중...</div>
          ) : !course ? (
            <div className="text-center py-20 text-gray-400">강의를 찾을 수 없습니다.</div>
          ) : (
            <>
              {/* 강의 정보 헤더 */}
              <div>
                <div className="flex justify-between items-start flex-wrap gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      {course.semester && <span className="badge bg-blue-50 text-blue-600 border border-blue-100">{course.semester}</span>}
                      {course.college && <span className="badge bg-indigo-100 text-indigo-700">{course.college}</span>}
                      {course.grade && <span className="badge bg-amber-50 text-amber-600 border border-amber-100">{course.grade}학년</span>}
                      {course.courseType && <span className="badge bg-gray-100 text-gray-600">{course.courseType}</span>}
                    </div>
                    <h1 className="text-xl font-bold text-gray-900">{course.name}</h1>
                    {course.nameOld && <p className="text-sm text-gray-400 mt-0.5">(구) {course.nameOld}</p>}
                    {course.stats.totalReviews > 0 && (
                      <div className="flex items-center gap-2 mt-2">
                        <StarRating value={Math.round(course.stats.avgSatisfaction)} />
                        <span className="text-sm text-gray-500">{course.stats.avgSatisfaction.toFixed(1)} ({course.stats.totalReviews}개 리뷰)</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <button
                      onClick={handleBasket}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                        inBasket ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-100 text-gray-700 hover:bg-blue-50 hover:text-blue-600'
                      }`}
                    >
                      {inBasket ? '✓ 바구니에 담김' : '수강바구니 담기'}
                    </button>
                    <button onClick={handleWriteReview} className="btn-secondary text-sm text-center">리뷰 작성</button>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                    <InfoRow label="개설학기" value={course.semester} />
                    <InfoRow label="단과대" value={course.college} />
                    <InfoRow label="개설학과" value={course.department} />
                    <InfoRow label="담당교수" value={course.professor ? `${course.professor} 교수` : null} />
                    <InfoRow label="학수번호" value={course.code} />
                    <InfoRow label="수업번호" value={course.classNo} />
                    <InfoRow label="이수구분" value={course.courseType} />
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
                </div>

                {course.description && (
                  <p className="text-gray-600 mt-3 pt-3 border-t border-gray-100 text-sm">{course.description}</p>
                )}
              </div>

              {!isLoggedIn() ? (
                <div>
                  <h3 className="text-base font-bold text-gray-900 mb-1">수강후기</h3>
                  <LoginGate onLogin={() => setShowAuth(true)} />
                </div>
              ) : (
                <>
                  {/* 리뷰 통계 */}
                  <div>
                    <h3 className="text-base font-bold text-gray-900 mb-3">수강후기 통계</h3>
                    <ReviewStats stats={course.stats} />
                  </div>

                  {/* 리뷰 목록 */}
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-base font-bold text-gray-900">
                        수강후기 <span className="text-gray-400 font-normal text-sm">({reviews?.totalElements ?? 0}개)</span>
                      </h3>
                    </div>

                    {reviews?.content.length === 0 ? (
                      <div className="text-center text-gray-400 py-8 text-sm">
                        아직 작성된 리뷰가 없습니다. 첫 번째 리뷰를 작성해보세요!
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {reviews?.content.map((r) => <ReviewCard key={r.id} review={r} />)}
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {showReviewForm && course && (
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
