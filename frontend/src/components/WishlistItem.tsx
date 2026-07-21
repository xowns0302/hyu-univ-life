import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Course } from '../types'
import { DAY_LABELS } from '../types'

interface Props {
  course: Course
  entryId: string  // 'course:{courseId}' 형식 — dnd-kit 정렬 id로 사용
  isOnTimetable: boolean
  isChecked: boolean
  onCheck: (entryId: string, checked: boolean) => void
  onToggle: (course: Course) => void
  onRemove: (courseId: string) => void
  onHover: (course: Course | null) => void
}

export default function WishlistItem({ course, entryId, isOnTimetable, isChecked, onCheck, onToggle, onRemove, onHover }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: entryId })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  }

  const scheduleText = course.schedules
    .map((s) => `${DAY_LABELS[s.day]} ${s.startTime}~${s.endTime}`)
    .join('  ')

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`border rounded-xl p-3 flex items-center gap-2 transition-colors select-none ${
        isDragging
          ? 'shadow-lg border-blue-300 bg-white'
          : isOnTimetable
          ? 'border-green-300 bg-green-50'
          : 'border-gray-200 bg-white hover:border-blue-200 hover:bg-blue-50/30'
      }`}
      onMouseEnter={() => onHover(course)}
      onMouseLeave={() => onHover(null)}
    >
      {/* 체크박스 */}
      <input
        type="checkbox"
        checked={isChecked}
        onChange={(e) => onCheck(entryId, e.target.checked)}
        onClick={(e) => e.stopPropagation()}
        className="w-4 h-4 rounded border-gray-300 text-blue-600 flex-shrink-0 cursor-pointer"
      />

      {/* 드래그 핸들 */}
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing flex-shrink-0 text-gray-300 hover:text-gray-400 touch-none"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
        </svg>
      </div>

      {/* 강의 정보 */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
          <span className="text-xs font-mono text-gray-400">{course.code}</span>
          <span className="text-xs text-gray-400">·</span>
          <span className="text-xs text-gray-400">{course.credits}학점</span>
        </div>
        <p className="font-medium text-sm text-gray-900 truncate">{course.name}</p>
        <p className="text-xs text-gray-500 truncate">{course.professor}</p>
        {scheduleText && (
          <p className="text-xs text-gray-400 mt-0.5 truncate">{scheduleText}</p>
        )}
      </div>

      {/* 시간표 추가/제거 */}
      <button
        onClick={(e) => { e.stopPropagation(); onToggle(course) }}
        title={isOnTimetable ? '시간표에서 제거' : '시간표에 추가'}
        className={`flex-shrink-0 p-1.5 rounded-lg transition-colors ${
          isOnTimetable
            ? 'text-green-600 bg-green-100 hover:bg-green-200'
            : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50'
        }`}
      >
        {isOnTimetable ? (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        )}
      </button>

      {/* 관심 목록에서 삭제 */}
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(course.id) }}
        title="관심 목록에서 삭제"
        className="flex-shrink-0 p-1.5 text-gray-300 hover:text-red-400 hover:bg-red-50 rounded-lg transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
