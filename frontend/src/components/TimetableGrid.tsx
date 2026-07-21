import type { Course } from '../types'

interface Props {
  courses: Array<{ course: Course; color: string }>
  ghostCourse?: Course | null
  ghostConflict?: boolean  // true면 빨간 ghost (충돌), false면 파란 ghost
  onInspect?: (courseId: string) => void  // 돋보기 아이콘 클릭 시 강의 상세 팝업 요청
}

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'] as const
const DAY_KO = ['월', '화', '수', '목', '금']
const DEFAULT_START = 9
const DEFAULT_END = 17
const HOUR_PX = 60

function computeHourRange(courses: Array<{ course: Course }>, ghost: Course | null) {
  let minH = DEFAULT_START
  let maxH = DEFAULT_END
  const all = [...courses.map((c) => c.course), ...(ghost ? [ghost] : [])]
  for (const c of all) {
    for (const s of c.schedules) {
      const [sh] = s.startTime.split(':').map(Number)
      const [eh, em] = s.endTime.split(':').map(Number)
      if (sh < minH) minH = sh
      const endH = em > 0 ? eh + 1 : eh
      if (endH > maxH) maxH = endH
    }
  }
  return { startHour: minH, endHour: maxH }
}

const COLORS = [
  { bg: '#3B82F6', text: '#fff' }, { bg: '#10B981', text: '#fff' },
  { bg: '#F59E0B', text: '#fff' }, { bg: '#EF4444', text: '#fff' },
  { bg: '#8B5CF6', text: '#fff' }, { bg: '#EC4899', text: '#fff' },
  { bg: '#06B6D4', text: '#fff' }, { bg: '#84CC16', text: '#fff' },
  { bg: '#F97316', text: '#fff' }, { bg: '#6366F1', text: '#fff' },
]

export function getCourseColor(index: number) {
  return COLORS[index % COLORS.length]
}

function toMinutes(t: string) {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export default function TimetableGrid({ courses, ghostCourse, ghostConflict = false, onInspect }: Props) {
  const { startHour, endHour } = computeHourRange(courses, ghostCourse ?? null)
  const totalHours = endHour - startHour
  const gridHeight = totalHours * HOUR_PX

  const ghostBg     = ghostConflict ? 'rgba(239,68,68,0.12)'  : 'rgba(59,130,246,0.12)'
  const ghostBorder = ghostConflict ? 'rgba(239,68,68,0.5)'   : 'rgba(59,130,246,0.5)'
  const ghostText   = ghostConflict ? '#ef4444'                : '#3b82f6'

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[560px]">
        {/* 헤더 */}
        <div className="flex border-b border-gray-200">
          <div className="w-14 flex-shrink-0" />
          {DAYS.map((_, i) => (
            <div key={i} className="flex-1 text-center text-sm font-semibold text-gray-700 py-2">
              {DAY_KO[i]}
            </div>
          ))}
        </div>

        {/* 그리드 본문 */}
        <div className="flex" style={{ height: gridHeight }}>
          {/* 시간 레이블 */}
          <div className="w-14 flex-shrink-0 relative">
            {Array.from({ length: totalHours }, (_, i) => (
              <div
                key={i}
                className="absolute right-2 text-xs text-gray-400"
                style={{ top: i * HOUR_PX - 6 }}
              >
                {startHour + i}시
              </div>
            ))}
          </div>

          {/* 각 요일 열 */}
          {DAYS.map((day, di) => (
            <div key={day} className="flex-1 relative border-l border-gray-100">
              {/* 시간 격자 */}
              {Array.from({ length: totalHours }, (_, i) => (
                <div
                  key={i}
                  className={`absolute w-full border-t ${i === 0 ? 'border-gray-200' : 'border-gray-100'}`}
                  style={{ top: i * HOUR_PX }}
                />
              ))}

              {/* 실제 강의 블록 */}
              {courses.map(({ course, color }) =>
                course.schedules
                  .filter((s) => s.day === day)
                  .map((slot, si) => {
                    const startMin = toMinutes(slot.startTime) - startHour * 60
                    const endMin   = toMinutes(slot.endTime)   - startHour * 60
                    const top    = (startMin / 60) * HOUR_PX
                    const height = ((endMin - startMin) / 60) * HOUR_PX
                    const colorObj = COLORS.find((c) => c.bg === color) ?? COLORS[0]
                    return (
                      <div
                        key={`${course.id}-${di}-${si}`}
                        className="group absolute inset-x-0.5 rounded-md px-1.5 py-1 overflow-hidden text-xs leading-tight"
                        style={{ top, height: height - 2, backgroundColor: colorObj.bg, color: colorObj.text }}
                      >
                        <p className="font-semibold truncate">{course.name}</p>
                        <p className="opacity-80 truncate">{course.professor}</p>
                        <p className="opacity-70">{slot.startTime}~{slot.endTime}</p>
                        {onInspect && (
                          <button
                            onClick={(e) => { e.stopPropagation(); onInspect(course.id) }}
                            title="강의 상세 보기"
                            className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-black/30 hover:bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                          >
                            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                                d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
                            </svg>
                          </button>
                        )}
                      </div>
                    )
                  })
              )}

              {/* 고스트(미리보기) 블록 */}
              {ghostCourse &&
                ghostCourse.schedules
                  .filter((s) => s.day === day)
                  .map((slot, si) => {
                    const startMin = toMinutes(slot.startTime) - startHour * 60
                    const endMin   = toMinutes(slot.endTime)   - startHour * 60
                    const top    = (startMin / 60) * HOUR_PX
                    const height = ((endMin - startMin) / 60) * HOUR_PX
                    return (
                      <div
                        key={`ghost-${di}-${si}`}
                        className="absolute inset-x-0.5 rounded-md px-1.5 py-1 overflow-hidden text-xs leading-tight border-2 border-dashed pointer-events-none"
                        style={{
                          top,
                          height: height - 2,
                          backgroundColor: ghostBg,
                          borderColor: ghostBorder,
                          color: ghostText,
                        }}
                      >
                        <p className="font-semibold truncate">{ghostCourse.name}</p>
                        <p className="opacity-80">{slot.startTime}~{slot.endTime}</p>
                      </div>
                    )
                  })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
