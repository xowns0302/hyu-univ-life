import { useEffect, useState, useCallback, useRef } from 'react'
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor,
  useSensor, useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, arrayMove,
} from '@dnd-kit/sortable'
import type { Course, TimetableVersion } from '../types'
import { basketApi } from '../api/basket'
import { useAuthStore } from '../store/useAuthStore'
import { useBasketStore } from '../store/useBasketStore'
import WishlistItem from '../components/WishlistItem'
import WishlistGroup, { type WishlistGroupData } from '../components/WishlistGroup'
import TimetableGrid, { getCourseColor } from '../components/TimetableGrid'
import TimetableWizard from '../components/TimetableWizard'
import AuthModal from '../components/AuthModal'
import CourseDetailModal from '../components/CourseDetailModal'

function toMin(t: string) {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function hasTimeConflict(a: Course, b: Course): boolean {
  for (const sa of a.schedules) {
    for (const sb of b.schedules) {
      if (sa.day === sb.day && toMin(sa.startTime) < toMin(sb.endTime) && toMin(sa.endTime) > toMin(sb.startTime))
        return true
    }
  }
  return false
}

function hasSameCode(a: Course, b: Course): boolean {
  return !!(a.code && b.code && a.code === b.code)
}

type ConflictError = { id: string; type: 'code' | 'time'; with: string }

const LS_KEY = 'timetable-groups'
const LS_VERSIONS_KEY = 'timetable-versions'

function loadGroupState() {
  try {
    const s = localStorage.getItem(LS_KEY)
    if (s) return JSON.parse(s) as { groups: WishlistGroupData[]; displayOrder: string[] }
  } catch {}
  return { groups: [] as WishlistGroupData[], displayOrder: [] as string[] }
}

function loadVersions(): TimetableVersion[] {
  try {
    const s = localStorage.getItem(LS_VERSIONS_KEY)
    if (s) return JSON.parse(s) as TimetableVersion[]
  } catch {}
  return []
}

// 현재 그룹 이름들에서 사용 중이지 않은 최소 번호 반환 ("그룹 N" 패턴)
function nextGroupNumber(groups: WishlistGroupData[]): number {
  const used = groups.map((g) => { const m = g.name.match(/^그룹 (\d+)$/); return m ? parseInt(m[1]) : 0 })
  let n = 1
  while (used.includes(n)) n++
  return n
}

// 강의가 1개 이하 남은 그룹을 자동 해제하여 standalone으로 내보냄
function dissolveSmallGroups(
  groups: WishlistGroupData[],
  order: string[],
): { groups: WishlistGroupData[]; displayOrder: string[] } {
  const toDissolve = groups.filter((g) => g.courseIds.length <= 1)
  if (toDissolve.length === 0) return { groups, displayOrder: order }

  const finalGroups = groups.filter((g) => g.courseIds.length > 1)
  let newOrder = [...order]
  for (const dg of toDissolve) {
    const gEntry = `group:${dg.id}`
    const idx = newOrder.indexOf(gEntry)
    const courseEntries = dg.courseIds.map((id) => `course:${id}`)
    if (idx !== -1) {
      newOrder = [...newOrder.slice(0, idx), ...courseEntries, ...newOrder.slice(idx + 1)]
    } else {
      for (const e of courseEntries) {
        if (!newOrder.includes(e)) newOrder.push(e)
      }
    }
  }
  return { groups: finalGroups, displayOrder: newOrder }
}

export default function Timetable() {
  const { isLoggedIn } = useAuthStore()
  const { items, setItems, removeItem } = useBasketStore()

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [ghostCourse, setGhostCourse] = useState<Course | null>(null)
  const [conflictError, setConflictError] = useState<ConflictError | null>(null)
  const [showAuth, setShowAuth] = useState(false)
  const [loadingWishlist, setLoadingWishlist] = useState(false)

  const [groups, setGroups] = useState<WishlistGroupData[]>(() => loadGroupState().groups)
  const [displayOrder, setDisplayOrder] = useState<string[]>(() => loadGroupState().displayOrder)
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set())
  const [basketLoaded, setBasketLoaded] = useState(false)

  const [showWizard, setShowWizard] = useState(false)
  const [inspectCourseId, setInspectCourseId] = useState<string | null>(null)
  const [timetableVersions, setTimetableVersions] = useState<TimetableVersion[]>(() => loadVersions())
  const [activeVersionId, setActiveVersionId] = useState<string | null>(null)
  const [editingVersionId, setEditingVersionId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const skipBlurCommitRef = useRef(false)

  // sync effect에서 stale closure 없이 최신 state를 읽기 위한 refs
  const groupsRef = useRef(groups)
  const displayOrderRef = useRef(displayOrder)
  useEffect(() => { groupsRef.current = groups }, [groups])
  useEffect(() => { displayOrderRef.current = displayOrder }, [displayOrder])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  // 장바구니 로드 — 완료 후 basketLoaded = true 로 sync 허용
  useEffect(() => {
    if (!isLoggedIn()) return
    setLoadingWishlist(true)
    basketApi.getAll()
      .then((data) => { setItems(data); setBasketLoaded(true) })
      .finally(() => setLoadingWishlist(false))
  }, [isLoggedIn, setItems])

  // localStorage 저장
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify({ groups, displayOrder }))
  }, [groups, displayOrder])

  useEffect(() => {
    localStorage.setItem(LS_VERSIONS_KEY, JSON.stringify(timetableVersions))
  }, [timetableVersions])

  // AI 챗 패널에서 버전을 저장하면 localStorage를 다시 읽어 동기화
  useEffect(() => {
    const reload = () => setTimetableVersions(loadVersions())
    window.addEventListener('timetable-versions-updated', reload)
    return () => window.removeEventListener('timetable-versions-updated', reload)
  }, [])

  const handleAddVersions = (incoming: TimetableVersion[]) => {
    setTimetableVersions((prev) => {
      const next = [...prev]
      const usedNums = prev.map((v) => { const m = v.name.match(/^버전 (\d+)$/); return m ? parseInt(m[1]) : 0 })
      let n = 1
      for (const v of incoming) {
        while (usedNums.includes(n)) n++
        usedNums.push(n)
        next.push({ ...v, name: `버전 ${n}` })
        n++
      }
      return next
    })
  }

  const handleDeleteVersion = (versionId: string) => {
    // 항상 최소 1개의 시간표(버전)는 남아있어야 함
    if (timetableVersions.length <= 1) return
    setTimetableVersions((prev) => prev.filter((v) => v.id !== versionId))
    if (activeVersionId === versionId) setActiveVersionId(null)
  }

  const handleStartRename = (v: TimetableVersion) => {
    setEditingVersionId(v.id)
    setEditingName(v.name)
  }

  const commitRename = (versionId: string) => {
    const trimmed = editingName.trim()
    if (trimmed) {
      setTimetableVersions((prev) => prev.map((v) => v.id === versionId ? { ...v, name: trimmed } : v))
    }
    setEditingVersionId(null)
  }

  const handleLoadVersion = (versionId: string) => {
    const version = timetableVersions.find((v) => v.id === versionId)
    if (!version) return
    const basketIds = new Set(items.map((i) => i.course.id))
    const loadableIds = version.courses.map((c) => c.id).filter((id) => basketIds.has(id))
    setSelected(new Set(loadableIds))
    setActiveVersionId(null)
  }

  // 장바구니 변경 시 displayOrder + groups 동기화
  // basketLoaded 이전에는 실행 금지 (items=[] 상태에서 groups를 지우는 것 방지)
  useEffect(() => {
    if (!basketLoaded) return

    const basketIds = new Set(items.map((i) => i.course.id))
    const prevGroups = groupsRef.current
    const prevOrder = displayOrderRef.current

    // 바구니에서 사라진 강의 제거 후 1개 이하 그룹 자동 해제
    const filtered = prevGroups.map((g) => ({ ...g, courseIds: g.courseIds.filter((id) => basketIds.has(id)) }))
    const { groups: newGroups, displayOrder: orderAfterDissolve } = dissolveSmallGroups(filtered, prevOrder)

    const inGroupIds = new Set(newGroups.flatMap((g) => g.courseIds))
    const validGroupIds = new Set(newGroups.map((g) => g.id))

    let newOrder = orderAfterDissolve.filter((entry) => {
      if (entry.startsWith('course:')) return basketIds.has(entry.slice(7)) && !inGroupIds.has(entry.slice(7))
      if (entry.startsWith('group:')) return validGroupIds.has(entry.slice(6))
      return false
    })

    const inOrderIds = new Set(newOrder.filter((e) => e.startsWith('course:')).map((e) => e.slice(7)))
    for (const item of items) {
      if (!inOrderIds.has(item.course.id) && !inGroupIds.has(item.course.id)) {
        newOrder = [...newOrder, `course:${item.course.id}`]
      }
    }

    setGroups(newGroups)
    setDisplayOrder(newOrder)
    setSelected((prev) => {
      const next = new Set(prev)
      for (const id of prev) { if (!basketIds.has(id)) next.delete(id) }
      return next
    })
  }, [items, basketLoaded])

  const selectedCourses = items.filter((i) => selected.has(i.course.id)).map((i) => i.course)

  // 시간표 추가/제거
  const toggleCourse = useCallback((course: Course) => {
    if (selected.has(course.id)) {
      setSelected((prev) => { const s = new Set(prev); s.delete(course.id); return s })
      setConflictError(null)
      return
    }

    const sameCode = selectedCourses.find((c) => hasSameCode(c, course))
    if (sameCode) {
      setConflictError({ id: course.id, type: 'code', with: sameCode.name })
      setTimeout(() => setConflictError((e) => (e?.id === course.id ? null : e)), 3000)
      return
    }

    const timeConflict = selectedCourses.find((c) => hasTimeConflict(c, course))
    if (timeConflict) {
      setConflictError({ id: course.id, type: 'time', with: timeConflict.name })
      setTimeout(() => setConflictError((e) => (e?.id === course.id ? null : e)), 3000)
      return
    }

    setSelected((prev) => new Set([...prev, course.id]))
    setGhostCourse(null)  // 추가 직후 ghost 제거
    setConflictError(null)
  }, [selected, selectedCourses])

  // 관심 목록에서 삭제
  const handleRemove = async (courseId: string) => {
    try {
      await basketApi.remove(courseId)
      removeItem(courseId)
      setSelected((prev) => { const s = new Set(prev); s.delete(courseId); return s })
      if (ghostCourse?.id === courseId) setGhostCourse(null)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      alert(msg || '오류가 발생했습니다.')
    }
  }

  // ghost 표시 (이미 시간표에 있는 과목은 ghost 불필요)
  const handleHover = useCallback((course: Course | null) => {
    if (!course || selected.has(course.id)) {
      setGhostCourse(null)
      return
    }
    setGhostCourse(course)
  }, [selected])

  // ghost 충돌 여부 (자기 자신은 제외)
  const ghostConflict = ghostCourse
    ? selectedCourses
        .filter((c) => c.id !== ghostCourse.id)
        .some((c) => hasSameCode(c, ghostCourse) || hasTimeConflict(c, ghostCourse))
    : false

  // 그룹 확장/축소
  const handleToggleExpand = (groupId: string) => {
    setGroups((prev) => prev.map((g) => g.id === groupId ? { ...g, expanded: !g.expanded } : g))
  }

  // 그룹에서 강의 제거 → standalone으로
  // 주의: setGroups updater 안에서 setDisplayOrder를 중첩 호출하면 Strict Mode에서 2회 실행되어 중복이 생김
  // → 이벤트 핸들러에서 클로저로 현재 상태를 직접 읽고 두 setter를 각각 호출
  const handleRemoveCourseFromGroup = (groupId: string, courseId: string) => {
    const group = groups.find((g) => g.id === groupId)
    if (!group) return

    const remainingIds = group.courseIds.filter((id) => id !== courseId)
    const groupIdx = displayOrder.indexOf(`group:${groupId}`)

    if (remainingIds.length <= 1) {
      // 1개 이하 남으면 그룹 자동 해제 — 꺼낸 강의 + 남은 강의 모두 standalone
      const toInsert = [courseId, ...remainingIds].map((id) => `course:${id}`)
      let newOrder = displayOrder.filter((e) => e !== `group:${groupId}`)
      const insertIdx = groupIdx !== -1 ? groupIdx : newOrder.length
      newOrder = [...newOrder.slice(0, insertIdx), ...toInsert, ...newOrder.slice(insertIdx)]
      setGroups(groups.filter((g) => g.id !== groupId))
      setDisplayOrder(newOrder)
    } else {
      const insertIdx = groupIdx !== -1 ? groupIdx + 1 : displayOrder.length
      const newOrder = [...displayOrder]
      newOrder.splice(insertIdx, 0, `course:${courseId}`)
      setGroups(groups.map((g) => g.id === groupId ? { ...g, courseIds: remainingIds } : g))
      setDisplayOrder(newOrder)
    }
  }

  // 체크박스 토글
  const handleCheck = (entryId: string, checked: boolean) => {
    setCheckedIds((prev) => {
      const next = new Set(prev)
      if (checked) { next.add(entryId) } else { next.delete(entryId) }
      return next
    })
  }

  // 그룹 액션 버튼 계산
  const checkedArr = [...checkedIds]
  const checkedGroupIds = checkedArr.filter((id) => id.startsWith('group:')).map((id) => id.slice(6))
  const checkedCourseEntries = checkedArr.filter((id) => id.startsWith('course:'))
  const checkedCourseIds = checkedCourseEntries.map((e) => e.slice(7))
  const isDissolvable = checkedGroupIds.length === 1 && checkedCourseIds.length === 0
  const canDoAction = isDissolvable || checkedIds.size >= 2
  const actionLabel = isDissolvable ? '그룹 해제' : '그룹으로 묶기'

  const handleGroupAction = () => {
    if (!canDoAction) return

    if (isDissolvable) {
      // 그룹 해제
      const groupId = checkedGroupIds[0]
      const group = groups.find((g) => g.id === groupId)
      if (!group) return
      setGroups((prev) => prev.filter((g) => g.id !== groupId))
      setDisplayOrder((prev) => {
        const idx = prev.indexOf(`group:${groupId}`)
        if (idx === -1) return [...prev, ...group.courseIds.map((id) => `course:${id}`)]
        const next = [...prev]
        next.splice(idx, 1, ...group.courseIds.map((id) => `course:${id}`))
        return next
      })
    } else {
      // 그룹으로 묶기 / 합치기
      const allCourseIds = [
        ...checkedCourseIds,
        ...checkedGroupIds.flatMap((gid) => groups.find((g) => g.id === gid)?.courseIds ?? []),
      ]
      // 중복 제거, 순서 유지
      const uniqueIds = [...new Set(allCourseIds)]

      if (checkedGroupIds.length === 0) {
        // 새 그룹 생성
        const newId = crypto.randomUUID()
        const newGroup: WishlistGroupData = { id: newId, name: `그룹 ${nextGroupNumber(groups)}`, courseIds: uniqueIds, expanded: true }
        setGroups((prev) => [...prev, newGroup])
        setDisplayOrder((prev) => {
          const courseSet = new Set(checkedCourseEntries)
          const filtered = prev.filter((e) => !courseSet.has(e))
          // 첫 번째 체크된 항목이 있던 위치에 그룹 삽입
          const firstIdx = prev.findIndex((e) => courseSet.has(e))
          const removedBefore = firstIdx === -1 ? 0 : prev.slice(0, firstIdx).filter((e) => courseSet.has(e)).length
          const insertIdx = firstIdx === -1 ? filtered.length : firstIdx - removedBefore
          const next = [...filtered]
          next.splice(insertIdx, 0, `group:${newId}`)
          return next
        })
      } else if (checkedGroupIds.length === 1 && checkedCourseIds.length > 0) {
        // 기존 그룹에 강의 추가
        const targetGid = checkedGroupIds[0]
        setGroups((prev) => prev.map((g) =>
          g.id === targetGid
            ? { ...g, courseIds: [...new Set([...g.courseIds, ...checkedCourseIds])] }
            : g
        ))
        setDisplayOrder((prev) => prev.filter((e) => !checkedCourseEntries.includes(e)))
      } else {
        // 그룹 여러 개 + 선택 강의 → 첫 번째 그룹으로 합치기
        const primaryGid = checkedGroupIds[0]
        const mergedIds = [...new Set([
          ...(groups.find((g) => g.id === primaryGid)?.courseIds ?? []),
          ...checkedGroupIds.slice(1).flatMap((gid) => groups.find((g) => g.id === gid)?.courseIds ?? []),
          ...checkedCourseIds,
        ])]
        setGroups((prev) =>
          prev
            .filter((g) => !checkedGroupIds.slice(1).includes(g.id))
            .map((g) => g.id === primaryGid ? { ...g, courseIds: mergedIds } : g)
        )
        const removedGroupEntries = new Set(checkedGroupIds.slice(1).map((gid) => `group:${gid}`))
        const removedCourseEntries = new Set(checkedCourseEntries)
        setDisplayOrder((prev) => prev.filter((e) => !removedGroupEntries.has(e) && !removedCourseEntries.has(e)))
      }
    }

    setCheckedIds(new Set())
  }

  // DnD 종료
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setDisplayOrder((prev) => {
      const oldIdx = prev.indexOf(active.id as string)
      const newIdx = prev.indexOf(over.id as string)
      if (oldIdx === -1 || newIdx === -1) return prev
      return arrayMove(prev, oldIdx, newIdx)
    })
  }

  const activeVersion = timetableVersions.find((v) => v.id === activeVersionId) ?? null

  const gridCourses = activeVersion
    ? activeVersion.courses.map((course, idx) => ({ course, color: getCourseColor(idx).bg }))
    : items.filter((i) => selected.has(i.course.id)).map((item, idx) => ({ course: item.course, color: getCourseColor(idx).bg }))

  const totalCredits = selectedCourses.reduce((sum, c) => sum + c.credits, 0)

  // 강의실/시간이 미지정이라 그리드에 표시되지 않는 강의 (계절학기, 원격 강의 등)
  const noScheduleCourses = gridCourses.filter(({ course }) => course.schedules.length === 0)

  // displayOrder에서 충돌 에러를 보여줄 standalone course ID 찾기
  function getStandaloneConflictCourseId(): string | null {
    if (!conflictError) return null
    const courseId = conflictError.id
    // standalone에 있으면 직접 보여주고, group 안에 있으면 null (그룹에서 처리 안 함)
    if (displayOrder.includes(`course:${courseId}`)) return courseId
    return null
  }
  const conflictStandaloneCourseId = getStandaloneConflictCourseId()

  if (!isLoggedIn()) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🗓</div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">로그인이 필요합니다</h2>
        <p className="text-gray-500 mb-6">시간표 페이지는 로그인 후 이용하실 수 있습니다.</p>
        <button onClick={() => setShowAuth(true)} className="btn-primary px-8">로그인</button>
        {showAuth && <AuthModal onClose={() => setShowAuth(false)} onSuccess={(auth) => { useAuthStore.getState().setAuth(auth); setShowAuth(false) }} />}
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">시간표</h1>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* 왼쪽: 관심 목록 */}
        <div className="lg:w-72 flex-shrink-0 flex flex-col" style={{ maxHeight: 'calc(100vh - 160px)' }}>
          <div className="card flex flex-col min-h-0 flex-1 p-0 overflow-hidden">
            {/* 헤더 */}
            <div className="px-4 pt-4 pb-3 border-b border-gray-100 flex-shrink-0">
              <h2 className="font-bold text-gray-900">
                관심 목록
                <span className="ml-2 text-sm font-normal text-gray-500">({items.length})</span>
              </h2>
            </div>

            {/* 스크롤 가능한 목록 영역 */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 min-h-0">
              {loadingWishlist ? (
                <p className="text-sm text-gray-400 text-center py-6">불러오는 중...</p>
              ) : items.length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <svg className="w-10 h-10 mx-auto mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  <p className="text-sm">강의 목록에서<br />관심 강의를 추가하세요</p>
                </div>
              ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={displayOrder} strategy={verticalListSortingStrategy}>
                    {displayOrder.map((entry) => {
                      if (entry.startsWith('group:')) {
                        const groupId = entry.slice(6)
                        const group = groups.find((g) => g.id === groupId)
                        if (!group) return null
                        return (
                          <WishlistGroup
                            key={entry}
                            group={group}
                            entryId={entry}
                            basketItems={items}
                            isChecked={checkedIds.has(entry)}
                            selected={selected}
                            onCheck={handleCheck}
                            onToggle={toggleCourse}
                            onHover={handleHover}
                            onRemoveCourse={handleRemoveCourseFromGroup}
                            onToggleExpand={handleToggleExpand}
                          />
                        )
                      }

                      if (entry.startsWith('course:')) {
                        const courseId = entry.slice(7)
                        const item = items.find((i) => i.course.id === courseId)
                        if (!item) return null
                        return (
                          <div key={entry}>
                            <WishlistItem
                              course={item.course}
                              entryId={entry}
                              isOnTimetable={selected.has(item.course.id)}
                              isChecked={checkedIds.has(entry)}
                              onCheck={handleCheck}
                              onToggle={toggleCourse}
                              onRemove={handleRemove}
                              onHover={handleHover}
                            />
                            {conflictStandaloneCourseId === courseId && conflictError && (
                              <div className="text-xs bg-red-50 border border-red-100 text-red-600 rounded-lg px-2 py-1.5 mt-1 flex items-start gap-1.5">
                                <svg className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                    d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                                </svg>
                                <span>
                                  {conflictError.type === 'code'
                                    ? <>동일 학수번호: <strong>{conflictError.with}</strong></>
                                    : <>시간 충돌: <strong>{conflictError.with}</strong></>}
                                </span>
                              </div>
                            )}
                          </div>
                        )
                      }

                      return null
                    })}
                  </SortableContext>
                </DndContext>
              )}
            </div>

            {/* 하단 고정: 그룹 버튼 + 마법사 버튼 */}
            {items.length > 0 && (
              <div className="px-4 py-3 border-t border-gray-100 flex-shrink-0 space-y-2">
                <button
                  onClick={handleGroupAction}
                  disabled={!canDoAction}
                  className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${
                    canDoAction
                      ? isDissolvable
                        ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {canDoAction ? actionLabel : '항목을 체크해서 그룹으로 묶기'}
                </button>
                <button
                  onClick={() => setShowWizard(true)}
                  className="w-full py-2 rounded-lg text-sm font-medium bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-200 transition-colors flex items-center justify-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                      d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                  시간표 마법사
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 오른쪽: 시간표 그리드 */}
        <div className="flex-1">
          <div className="card">
            {/* 버전 탭 */}
            <div className="flex items-center gap-1.5 mb-4 flex-wrap">
              <button
                onClick={() => setActiveVersionId(null)}
                className={`px-3 py-1.5 text-sm font-medium rounded-full border transition-colors ${
                  activeVersionId === null
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
                }`}
              >
                내 시간표
              </button>
              {timetableVersions.map((v) => (
                <div key={v.id} className="group relative">
                  {editingVersionId === v.id ? (
                    <input
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onFocus={(e) => e.currentTarget.select()}
                      onBlur={() => {
                        if (skipBlurCommitRef.current) { skipBlurCommitRef.current = false; return }
                        commitRename(v.id)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.currentTarget.blur()
                        if (e.key === 'Escape') { skipBlurCommitRef.current = true; setEditingVersionId(null) }
                      }}
                      className="px-3 py-1.5 text-sm font-medium rounded-full border border-indigo-400 outline-none w-24"
                    />
                  ) : (
                    <button
                      onClick={() => setActiveVersionId(v.id)}
                      onDoubleClick={() => handleStartRename(v)}
                      title="더블클릭하여 이름 수정"
                      className={`px-3 py-1.5 text-sm font-medium rounded-full border transition-colors ${
                        activeVersionId === v.id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      {v.name}
                    </button>
                  )}
                  {timetableVersions.length > 1 && editingVersionId !== v.id && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteVersion(v.id) }}
                      title="버전 삭제"
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-gray-400 hover:bg-red-500 text-white text-[10px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              {activeVersionId === null && selected.size > 0 && (
                <div className="ml-auto flex items-center gap-3">
                  <span className="text-sm text-gray-500">{selected.size}과목</span>
                  <span className="text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                    총 {totalCredits}학점
                  </span>
                </div>
              )}
            </div>

            <div className="relative">
              <TimetableGrid
                courses={gridCourses}
                ghostCourse={activeVersionId ? null : ghostCourse}
                ghostConflict={ghostConflict}
                onInspect={setInspectCourseId}
              />
              {gridCourses.length === 0 && !ghostCourse && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-400 pointer-events-none">
                  <div className="text-center">
                    <svg className="w-12 h-12 mx-auto mb-3 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-sm">관심 목록에서 강의를 추가하세요</p>
                  </div>
                </div>
              )}
            </div>

            {/* 강의시간 비지정 강의 (계절학기·원격 등 그리드에 표시되지 않는 강의) */}
            {noScheduleCourses.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-100">
                <p className="text-xs text-gray-400 mb-2">강의시간 비지정 강의</p>
                <div className="flex flex-wrap gap-1.5">
                  {noScheduleCourses.map(({ course, color }) => (
                    <button
                      key={course.id}
                      onClick={() => setInspectCourseId(course.id)}
                      title="강의 상세 보기"
                      className="flex items-center gap-1.5 text-xs bg-gray-50 hover:bg-gray-100 text-gray-600 px-2 py-1 rounded-lg border border-gray-100 transition-colors"
                    >
                      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                      <span className="font-medium">{course.name}</span>
                      <span className="text-gray-400">{course.professor}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 버전 액션 버튼 */}
            {activeVersionId !== null && (
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-3">
                <button
                  onClick={() => handleLoadVersion(activeVersionId)}
                  className="flex-1 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  내 시간표로 불러오기
                </button>
                <button
                  onClick={() => handleDeleteVersion(activeVersionId)}
                  disabled={timetableVersions.length <= 1}
                  title={timetableVersions.length <= 1 ? '최소 1개의 시간표는 남아있어야 합니다' : undefined}
                  className="px-4 py-2 rounded-lg border border-red-200 text-red-500 text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                >
                  이 버전 삭제
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onSuccess={(auth) => { useAuthStore.getState().setAuth(auth); setShowAuth(false) }}
        />
      )}

      {showWizard && (
        <TimetableWizard
          items={items}
          groups={groups}
          displayOrder={displayOrder}
          onClose={() => setShowWizard(false)}
          onAddVersions={handleAddVersions}
        />
      )}

      {inspectCourseId && (
        <CourseDetailModal courseId={inspectCourseId} onClose={() => setInspectCourseId(null)} />
      )}
    </div>
  )
}
