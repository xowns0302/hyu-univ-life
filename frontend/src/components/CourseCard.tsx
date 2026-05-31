import { Link } from 'react-router-dom'
import type { Course } from '../types'
import { DAY_LABELS } from '../types'
import StarRating from './StarRating'
import { useAuthStore } from '../store/useAuthStore'
import { useBasketStore } from '../store/useBasketStore'
import { basketApi } from '../api/basket'

interface Props {
  course: Course
  onLoginRequired?: () => void
}

const DEPT_COLORS: Record<string, string> = {
  '컴퓨터공학부': 'bg-blue-100 text-blue-700',
  '수학과': 'bg-purple-100 text-purple-700',
}

export default function CourseCard({ course, onLoginRequired }: Props) {
  const { isLoggedIn } = useAuthStore()
  const { isInBasket, addItem, removeItem } = useBasketStore()
  const inBasket = isInBasket(course.id)

  const handleBasket = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!isLoggedIn()) { onLoginRequired?.(); return }

    try {
      if (inBasket) {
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

  const scheduleText = course.schedules.map((s) =>
    `${DAY_LABELS[s.day]} ${s.startTime}~${s.endTime}`
  ).join(', ')

  return (
    <Link to={`/courses/${course.id}`} className="card hover:shadow-md hover:border-blue-200 transition-all block">
      <div className="flex justify-between items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className={`badge ${DEPT_COLORS[course.department] || 'bg-gray-100 text-gray-600'}`}>
              {course.department}
            </span>
            {course.grade && (
              <span className="text-xs bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded-full border border-amber-100">
                {course.grade}학년
              </span>
            )}
            <span className="text-xs text-gray-400">{course.code}</span>
            <span className="text-xs text-gray-400">{course.credits}학점</span>
          </div>

          <h3 className="font-semibold text-gray-900 truncate">{course.name}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{course.professor} 교수 · {course.section}분반</p>

          {scheduleText && (
            <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1">
              <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {scheduleText}
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <button
            onClick={handleBasket}
            title={inBasket ? '관심 목록에서 삭제' : '관심 목록에 추가'}
            className={`p-2 rounded-lg transition-colors ${
              inBasket
                ? 'text-red-500 bg-red-50 hover:bg-red-100'
                : 'text-gray-400 hover:text-red-400 hover:bg-red-50'
            }`}
          >
            <svg className="w-5 h-5" fill={inBasket ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>

          {course.reviewCount > 0 && (
            <div className="flex flex-col items-end gap-0.5">
              <StarRating value={Math.round(course.avgSatisfaction ?? 0)} size="sm" />
              <span className="text-xs text-gray-400">리뷰 {course.reviewCount}개</span>
            </div>
          )}
        </div>
      </div>

      {course.description && (
        <p className="text-sm text-gray-500 mt-3 line-clamp-2">{course.description}</p>
      )}
    </Link>
  )
}
