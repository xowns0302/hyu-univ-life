import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Course, BasketItem } from '../types'
import { DAY_LABELS } from '../types'

export interface WishlistGroupData {
  id: string
  name: string
  courseIds: string[]
  expanded: boolean
}

interface Props {
  group: WishlistGroupData
  entryId: string  // 'group:{groupId}'
  basketItems: BasketItem[]
  isChecked: boolean
  selected: Set<string>  // course IDs on timetable
  onCheck: (entryId: string, checked: boolean) => void
  onToggle: (course: Course) => void
  onHover: (course: Course | null) => void
  onRemoveCourse: (groupId: string, courseId: string) => void
  onToggleExpand: (groupId: string) => void
}

export default function WishlistGroup({
  group, entryId, basketItems, isChecked, selected,
  onCheck, onToggle, onHover, onRemoveCourse, onToggleExpand,
}: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: entryId })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  }

  const courses = group.courseIds
    .map((id) => basketItems.find((i) => i.course.id === id)?.course)
    .filter((c): c is Course => !!c)

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`border rounded-xl overflow-hidden transition-colors select-none ${
        isDragging ? 'shadow-lg border-blue-400' : 'border-blue-200 bg-blue-50/40'
      }`}
    >
      {/* 그룹 헤더 */}
      <div className="px-3 py-2.5 flex items-center gap-2">
        <input
          type="checkbox"
          checked={isChecked}
          onChange={(e) => onCheck(entryId, e.target.checked)}
          onClick={(e) => e.stopPropagation()}
          className="w-4 h-4 rounded border-gray-300 text-blue-600 flex-shrink-0 cursor-pointer"
        />

        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing flex-shrink-0 text-gray-300 hover:text-gray-400 touch-none"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
          </svg>
        </div>

        <svg className="w-4 h-4 text-blue-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
        </svg>

        <span className="flex-1 font-semibold text-sm text-gray-800 min-w-0 truncate">{group.name}</span>

        <span className="text-xs bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded-full font-medium flex-shrink-0">
          {courses.length}
        </span>

        <button
          onClick={() => onToggleExpand(group.id)}
          className="flex-shrink-0 p-1 text-gray-400 hover:text-gray-600 rounded transition-colors"
        >
          <svg
            className={`w-4 h-4 transition-transform duration-200 ${group.expanded ? 'rotate-180' : ''}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* 확장 시 강의 목록 */}
      {group.expanded && courses.length > 0 && (
        <div className="border-t border-blue-100 divide-y divide-blue-50">
          {courses.map((course) => {
            const isOnTimetable = selected.has(course.id)
            const scheduleText = course.schedules
              .map((s) => `${DAY_LABELS[s.day]} ${s.startTime}~${s.endTime}`)
              .join('  ')
            return (
              <div
                key={course.id}
                className={`px-3 py-2 flex items-center gap-2 ${
                  isOnTimetable ? 'bg-green-50' : 'bg-white/70 hover:bg-blue-50/60'
                }`}
                onMouseEnter={() => onHover(course)}
                onMouseLeave={() => onHover(null)}
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-xs text-gray-900 truncate">{course.name}</p>
                  <p className="text-xs text-gray-500 truncate">{course.professor}</p>
                  {scheduleText && (
                    <p className="text-xs text-gray-400 truncate">{scheduleText}</p>
                  )}
                </div>

                <button
                  onClick={() => onToggle(course)}
                  title={isOnTimetable ? '시간표에서 제거' : '시간표에 추가'}
                  className={`flex-shrink-0 p-1 rounded-lg transition-colors ${
                    isOnTimetable
                      ? 'text-green-600 bg-green-100 hover:bg-green-200'
                      : 'text-gray-400 hover:text-blue-600 hover:bg-blue-100'
                  }`}
                >
                  {isOnTimetable ? (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  )}
                </button>

                <button
                  onClick={() => onRemoveCourse(group.id, course.id)}
                  title="그룹에서 제거"
                  className="flex-shrink-0 p-1 text-gray-300 hover:text-red-400 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
