import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { BasketItem } from '../types'
import { DAY_LABELS } from '../types'

interface Props {
  item: BasketItem
  groupIndex: number
  isGrouped: boolean
  isSelected: boolean
  onToggle: (courseId: string) => void
  onRemove: (courseId: string) => void
}

export default function SortableBasketItem({ item, groupIndex, isGrouped, isSelected, onToggle, onRemove }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.course.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : 'auto',
  }

  const scheduleText = item.course.schedules.map((s) =>
    `${DAY_LABELS[s.day]} ${s.startTime}~${s.endTime}`
  ).join(' / ')

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`border rounded-xl p-3 flex items-center gap-3 select-none transition-colors ${
        isDragging ? 'shadow-lg border-blue-300 bg-white' :
        isSelected ? 'border-green-300 bg-green-50' :
        isGrouped ? 'border-blue-200 bg-blue-50' :
        'border-gray-200 bg-white hover:border-gray-300'
      }`}
    >
      {/* 드래그 핸들 + 그룹 번호 */}
      <div
        {...attributes}
        {...listeners}
        className="flex flex-col items-center gap-1 cursor-grab active:cursor-grabbing flex-shrink-0"
      >
        <span className={`w-6 h-6 text-white text-xs rounded-full flex items-center justify-center font-bold ${
          isSelected ? 'bg-green-500' : isGrouped ? 'bg-blue-400' : 'bg-blue-600'
        }`}>
          {groupIndex}
        </span>
        <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
        </svg>
      </div>

      {/* 강의 정보 */}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-gray-900 truncate">{item.course.name}</p>
        <p className="text-xs text-gray-500 truncate">{item.course.professor} · {item.course.credits}학점</p>
        {scheduleText && (
          <p className="text-xs text-gray-400 mt-0.5 truncate">{scheduleText}</p>
        )}
      </div>

      {/* 시간표 추가/제거 토글 */}
      <button
        onClick={() => onToggle(item.course.id)}
        title={isSelected ? '시간표에서 제거' : '시간표에 추가'}
        className={`flex-shrink-0 p-1.5 rounded-lg transition-colors ${
          isSelected
            ? 'text-green-600 bg-green-100 hover:bg-green-200'
            : 'text-gray-400 hover:text-green-600 hover:bg-green-50'
        }`}
      >
        {isSelected ? (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        )}
      </button>

      {/* 삭제 버튼 */}
      <button
        onClick={() => onRemove(item.course.id)}
        className="flex-shrink-0 p-1.5 text-gray-300 hover:text-red-400 hover:bg-red-50 rounded-lg transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
