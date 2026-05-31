import { useState, useMemo } from 'react'
import type { BasketItem, Course, WizardTimetable, TimetableVersion } from '../types'
import type { WishlistGroupData } from './WishlistGroup'
import TimetableGrid, { getCourseColor } from './TimetableGrid'
import { timetableApi } from '../api/timetable'

interface Props {
  items: BasketItem[]
  groups: WishlistGroupData[]
  displayOrder: string[]
  onClose: () => void
  onAddVersions: (versions: TimetableVersion[]) => void
}

function getWizardCourses(tt: WizardTimetable): Course[] {
  return [
    ...tt.mandatory,
    ...tt.groupResults.filter((r) => r.included && r.selectedCourse).map((r) => r.selectedCourse as Course),
  ]
}

export default function TimetableWizard({ items, groups, displayOrder, onClose, onAddVersions }: Props) {
  const [step, setStep] = useState<1 | 2>(1)
  const [mandatoryIds, setMandatoryIds] = useState<Set<string>>(new Set())
  const [maxResults, setMaxResults] = useState(5)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [wizardTimetables, setWizardTimetables] = useState<WizardTimetable[]>([])
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const courseById = useMemo(() => {
    const map = new Map<string, Course>()
    for (const item of items) map.set(item.course.id, item.course)
    return map
  }, [items])

  const groupById = useMemo(() => {
    const map = new Map<string, WishlistGroupData>()
    for (const g of groups) map.set(g.id, g)
    return map
  }, [groups])

  const toggleMandatory = (courseId: string) => {
    setMandatoryIds((prev) => {
      const next = new Set(prev)
      if (next.has(courseId)) next.delete(courseId)
      else next.add(courseId)
      return next
    })
  }

  const handleGenerate = async () => {
    setLoading(true)
    setApiError(null)
    try {
      const wizardGroups: string[][] = []
      for (const entry of displayOrder) {
        if (entry.startsWith('group:')) {
          const group = groupById.get(entry.slice(6))
          if (!group) continue
          const nonMandatory = group.courseIds.filter((id) => !mandatoryIds.has(id))
          if (nonMandatory.length > 0) wizardGroups.push(nonMandatory)
        } else if (entry.startsWith('course:')) {
          const courseId = entry.slice(7)
          if (!mandatoryIds.has(courseId)) wizardGroups.push([courseId])
        }
      }
      const result = await timetableApi.wizardGenerate({
        mandatoryCourseIds: [...mandatoryIds],
        groups: wizardGroups,
        maxResults,
      })
      if (result.error) {
        setApiError(result.error)
      } else {
        setWizardTimetables(result.timetables)
        setStep(2)
        if (result.timetables.length > 0) setHoveredId(result.timetables[0].id)
      }
    } catch {
      setApiError('시간표 생성 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleAddVersions = () => {
    const versions: TimetableVersion[] = wizardTimetables
      .filter((tt) => selectedIds.has(tt.id))
      .map((tt) => ({ id: tt.id, name: '', courses: getWizardCourses(tt) }))
    onAddVersions(versions)
    onClose()
  }

  const previewCourses = useMemo(() => {
    const tt = wizardTimetables.find((t) => t.id === hoveredId)
    if (!tt) return []
    return getWizardCourses(tt).map((course, idx) => ({ course, color: getCourseColor(idx).bg }))
  }, [hoveredId, wizardTimetables])

  // ── Step 1: Configure ──────────────────────────────────────────

  if (step === 1) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg flex flex-col" style={{ maxHeight: '90vh' }}>
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
            <h2 className="text-lg font-bold text-gray-900">시간표 마법사</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
            <p className="text-sm text-gray-500 pb-1">
              <span className="font-medium text-blue-600">필수</span> 강의는 반드시 포함됩니다.
              나머지는 그룹 우선순위대로 충돌 없는 최적 조합을 찾습니다.
            </p>

            {displayOrder.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-8">관심 목록이 비어있습니다.</p>
            )}

            {(() => {
              let groupPriority = 0
              return displayOrder.map((entry) => {
                if (entry.startsWith('group:')) {
                  const group = groupById.get(entry.slice(6))
                  if (!group) return null
                  groupPriority++
                  const priority = groupPriority
                  return (
                    <div key={entry} className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 px-3 py-1.5 flex items-center gap-2 border-b border-gray-100">
                        <span className="text-xs bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded-full">{priority}순위</span>
                        <span className="text-xs font-semibold text-gray-700">{group.name}</span>
                        <span className="text-xs text-gray-400">({group.courseIds.length}개 중 1개 선택)</span>
                      </div>
                      <div className="divide-y divide-gray-50">
                        {group.courseIds.map((cid) => {
                          const course = courseById.get(cid)
                          if (!course) return null
                          const isMandatory = mandatoryIds.has(cid)
                          return (
                            <div key={cid} className={`px-3 py-2 flex items-center gap-2 ${isMandatory ? 'bg-blue-50' : ''}`}>
                              <button
                                onClick={() => toggleMandatory(cid)}
                                className={`text-xs px-2 py-0.5 rounded-full border flex-shrink-0 transition-colors ${
                                  isMandatory
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'text-gray-400 border-gray-300 hover:border-blue-400 hover:text-blue-500'
                                }`}
                              >
                                필수
                              </button>
                              <span className="text-sm text-gray-800 flex-1 truncate">{course.name}</span>
                              <span className="text-xs text-gray-400 flex-shrink-0">{course.professor}</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                }

                if (entry.startsWith('course:')) {
                  const course = courseById.get(entry.slice(7))
                  if (!course) return null
                  const isMandatory = mandatoryIds.has(course.id)
                  return (
                    <div
                      key={entry}
                      className={`border rounded-lg px-3 py-2 flex items-center gap-2 ${isMandatory ? 'border-blue-200 bg-blue-50' : 'border-gray-200'}`}
                    >
                      <button
                        onClick={() => toggleMandatory(course.id)}
                        className={`text-xs px-2 py-0.5 rounded-full border flex-shrink-0 transition-colors ${
                          isMandatory
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'text-gray-400 border-gray-300 hover:border-blue-400 hover:text-blue-500'
                        }`}
                      >
                        필수
                      </button>
                      <span className="text-sm text-gray-800 flex-1 truncate">{course.name}</span>
                      <span className="text-xs text-gray-400 flex-shrink-0">{course.professor}</span>
                    </div>
                  )
                }

                return null
              })
            })()}
          </div>

          <div className="px-5 py-4 border-t border-gray-100 flex-shrink-0 space-y-3">
            <div className="flex items-center gap-3">
              <label className="text-sm text-gray-600 flex-shrink-0 w-24">최대 결과 수</label>
              <input
                type="range" min={1} max={20} value={maxResults}
                onChange={(e) => setMaxResults(Number(e.target.value))}
                className="flex-1"
              />
              <span className="text-sm font-bold text-blue-600 w-6 text-right">{maxResults}</span>
            </div>
            {apiError && <p className="text-xs text-red-500">{apiError}</p>}
            <button
              onClick={handleGenerate}
              disabled={loading || items.length === 0}
              className="w-full py-2.5 rounded-lg bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? '생성 중...' : '시간표 생성하기'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Step 2: Results ────────────────────────────────────────────

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl flex flex-col" style={{ maxHeight: '90vh' }}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setStep(1)} className="text-sm text-gray-400 hover:text-gray-600">
              ← 다시 설정
            </button>
            <h2 className="text-lg font-bold text-gray-900">
              생성된 시간표
              <span className="ml-2 text-sm font-normal text-gray-500">({wizardTimetables.length}개)</span>
            </h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>

        <div className="flex flex-1 min-h-0">
          {/* Left: result list */}
          <div className="w-64 flex-shrink-0 border-r border-gray-100 overflow-y-auto p-3 space-y-2">
            {wizardTimetables.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">생성된 시간표가 없습니다.</p>
            ) : (
              wizardTimetables.map((tt, idx) => {
                const isActive = hoveredId === tt.id
                const isSelected = selectedIds.has(tt.id)
                return (
                  <div
                    key={tt.id}
                    onMouseEnter={() => setHoveredId(tt.id)}
                    className={`rounded-lg border p-3 cursor-pointer transition-all ${
                      isActive ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() =>
                          setSelectedIds((prev) => {
                            const next = new Set(prev)
                            if (next.has(tt.id)) next.delete(tt.id)
                            else next.add(tt.id)
                            return next
                          })
                        }
                        onClick={(e) => e.stopPropagation()}
                        className="mt-0.5 flex-shrink-0 cursor-pointer"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800">시간표 {idx + 1}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <span className="text-xs bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">
                            {tt.groupsIncluded}/{tt.totalGroups} 그룹
                          </span>
                          <span className="text-xs bg-green-50 text-green-600 px-1.5 py-0.5 rounded">
                            {tt.totalCredits}학점
                          </span>
                          <span className="text-xs bg-gray-50 text-gray-500 px-1.5 py-0.5 rounded">
                            공강 {tt.idleMinutes}분
                          </span>
                        </div>
                        {tt.groupResults.length > 0 && (
                          <div className="mt-1.5 space-y-0.5">
                            {tt.groupResults.map((gr) => (
                              <div
                                key={gr.groupIndex}
                                className={`text-xs ${gr.included ? 'text-gray-600' : 'text-gray-400 line-through'}`}
                              >
                                그룹{gr.groupIndex + 1}:{' '}
                                {gr.included && gr.selectedCourse ? gr.selectedCourse.name : '제외'}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Right: grid preview */}
          <div className="flex-1 overflow-auto p-4 min-w-0">
            {previewCourses.length > 0 ? (
              <TimetableGrid courses={previewCourses} />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                <p className="text-sm">결과에 마우스를 올리면 미리보기가 표시됩니다.</p>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-gray-100 flex-shrink-0 flex items-center justify-between">
          <p className="text-sm text-gray-500">{selectedIds.size}개 선택됨</p>
          <button
            onClick={handleAddVersions}
            disabled={selectedIds.size === 0}
            className="px-6 py-2 rounded-lg bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            시간표에 추가! ({selectedIds.size})
          </button>
        </div>
      </div>
    </div>
  )
}
