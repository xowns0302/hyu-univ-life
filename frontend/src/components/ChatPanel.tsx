import { useEffect, useRef, useState } from 'react'
import { streamChat, type ChatMessage, type WizardResultTimetable } from '../api/agent'
import { basketApi } from '../api/basket'
import { useAuthStore } from '../store/useAuthStore'
import { useBasketStore } from '../store/useBasketStore'
import type { Course, TimetableVersion } from '../types'
import AuthModal from './AuthModal'
import LoginGate from './LoginGate'

interface DisplayMessage extends ChatMessage {
  /** 어시스턴트 턴 중 실행된 도구 호출 로그 */
  toolCalls?: string[]
  /** 시간표 마법사 결과 (버전 저장용 구조화 데이터) */
  wizardTimetables?: WizardResultTimetable[]
  streaming?: boolean
}

const LS_VERSIONS_KEY = 'timetable-versions'

/** 마법사 결과 하나를 관심목록에 담고 시간표 버전으로 저장한다. */
async function saveTimetableAsVersion(t: WizardResultTimetable): Promise<string> {
  const store = useBasketStore.getState()
  // 1. 관심목록에 없는 과목은 추가 (개별 실패는 무시하고 진행)
  for (const c of t.courses) {
    if (!store.isInBasket(c.id)) {
      try {
        await basketApi.add(c.id)
      } catch {
        /* 이미 담겨 있거나 일시 오류 — 아래 전체 동기화에서 확인됨 */
      }
    }
  }
  // 2. 서버 기준으로 관심목록 동기화 후 전체 Course 객체 확보
  const items = await basketApi.getAll()
  useBasketStore.getState().setItems(items)
  const byId = new Map(items.map((i) => [i.course.id, i.course]))
  const courses = t.courses
    .map((c) => byId.get(c.id))
    .filter((c): c is Course => !!c)

  // 3. 기존 버전 목록에 "버전 N" 이름으로 추가 (Timetable 페이지와 같은 규칙)
  let versions: TimetableVersion[] = []
  try {
    const s = localStorage.getItem(LS_VERSIONS_KEY)
    if (s) versions = JSON.parse(s) as TimetableVersion[]
  } catch { /* 손상된 저장값은 무시 */ }
  const usedNums = versions.map((v) => {
    const m = v.name.match(/^버전 (\d+)$/)
    return m ? parseInt(m[1]) : 0
  })
  let n = 1
  while (usedNums.includes(n)) n++
  const name = `버전 ${n}`
  versions.push({ id: crypto.randomUUID(), name, courses })
  localStorage.setItem(LS_VERSIONS_KEY, JSON.stringify(versions))

  // 4. 시간표 페이지가 열려 있으면 다시 읽도록 알림
  window.dispatchEvent(new CustomEvent('timetable-versions-updated'))
  return name
}

const TOOL_LABELS: Record<string, string> = {
  search_courses: '강의 검색',
  get_course_detail: '강의 상세 조회',
  get_filter_options: '필터 목록 조회',
  get_reviews: '수강 후기 조회',
  run_timetable_wizard: '시간표 조합 생성',
}

const SUGGESTIONS = [
  '컴퓨터소프트웨어학부 4학년 전공 뭐 있어?',
  '금요일 공강으로 15학점 시간표 짜줘',
  '과제 적고 평점 좋은 3학점 교양 추천해줘',
]

export default function ChatPanel() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<DisplayMessage[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [savedVersions, setSavedVersions] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [showAuth, setShowAuth] = useState(false)
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn())
  const scrollRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  const handleSaveVersion = async (t: WizardResultTimetable) => {
    if (savingId || savedVersions[t.id]) return
    setSavingId(t.id)
    try {
      const name = await saveTimetableAsVersion(t)
      setSavedVersions((prev) => ({ ...prev, [t.id]: name }))
    } catch {
      alert('저장에 실패했습니다. 로그인 상태를 확인해 주세요.')
    } finally {
      setSavingId(null)
    }
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, open])

  const send = async (text: string) => {
    const content = text.trim()
    if (!content || busy) return
    setInput('')
    setBusy(true)

    const history: ChatMessage[] = [
      ...messages.filter((m) => m.content).map(({ role, content }) => ({ role, content })),
      { role: 'user', content },
    ]
    setMessages((prev) => [
      ...prev,
      { role: 'user', content },
      { role: 'assistant', content: '', toolCalls: [], streaming: true },
    ])

    abortRef.current = new AbortController()
    try {
      await streamChat(
        history,
        (e) => {
          setMessages((prev) => {
            const next = [...prev]
            const last = { ...next[next.length - 1] }
            if (e.type === 'text') last.content += e.text
            else if (e.type === 'tool_call')
              last.toolCalls = [...(last.toolCalls ?? []), TOOL_LABELS[e.name] ?? e.name]
            else if (e.type === 'wizard_result') last.wizardTimetables = e.timetables
            else if (e.type === 'error') last.content += `\n⚠️ ${e.message}`
            else if (e.type === 'done') last.streaming = false
            next[next.length - 1] = last
            return next
          })
        },
        abortRef.current.signal
      )
    } catch {
      setMessages((prev) => {
        const next = [...prev]
        const last = { ...next[next.length - 1] }
        if (!last.content) last.content = '⚠️ 에이전트 서버에 연결할 수 없습니다.'
        last.streaming = false
        next[next.length - 1] = last
        return next
      })
    } finally {
      setBusy(false)
      setMessages((prev) =>
        prev.map((m, i) => (i === prev.length - 1 ? { ...m, streaming: false } : m))
      )
    }
  }

  return (
    <>
      {/* 플로팅 버튼 */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
        aria-label="AI 도우미 열기"
      >
        {open ? (
          <span className="text-xl leading-none">✕</span>
        ) : (
          <span className="text-2xl leading-none">🤖</span>
        )}
      </button>

      {/* 패널 */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-[380px] max-w-[calc(100vw-3rem)] h-[560px] max-h-[calc(100vh-8rem)] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-blue-600 text-white">
            <p className="font-semibold text-sm">AI 수강 도우미</p>
            <p className="text-xs text-blue-100">강의 검색부터 시간표 생성까지 대신 해드려요</p>
          </div>

          {!isLoggedIn ? (
            <div className="flex-1 flex items-center justify-center px-6">
              <LoginGate onLogin={() => setShowAuth(true)} />
            </div>
          ) : (
          <>
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm text-gray-500 mt-2">이렇게 물어보세요:</p>
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="block w-full text-left text-sm px-3 py-2 rounded-lg border border-gray-200 text-gray-700 hover:border-blue-400 hover:bg-blue-50 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={
                    m.role === 'user'
                      ? 'max-w-[85%] px-3 py-2 rounded-2xl rounded-br-sm bg-blue-600 text-white text-sm whitespace-pre-wrap'
                      : 'max-w-[92%] px-3 py-2 rounded-2xl rounded-bl-sm bg-gray-100 text-gray-800 text-sm whitespace-pre-wrap'
                  }
                >
                  {m.toolCalls && m.toolCalls.length > 0 && (
                    <div className="mb-1 space-y-0.5">
                      {m.toolCalls.map((t, j) => (
                        <p key={j} className="text-xs text-blue-600">⚙ {t}</p>
                      ))}
                    </div>
                  )}
                  {m.content || (m.streaming ? '생각 중…' : '')}
                  {m.wizardTimetables && m.wizardTimetables.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {m.wizardTimetables.map((t, ti) => (
                        <div key={t.id} className="rounded-xl border border-indigo-200 bg-white p-2.5">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-semibold text-indigo-700">추천 {ti + 1}</span>
                            <span className="text-xs text-gray-500">
                              {t.totalCredits}학점 · 공강 {Math.round(t.idleMinutes / 60)}시간
                            </span>
                          </div>
                          <ul className="mb-2 space-y-0.5">
                            {t.courses.map((c) => (
                              <li key={c.id} className="text-xs text-gray-700">
                                {c.name} <span className="text-gray-400">({c.schedule})</span>
                              </li>
                            ))}
                          </ul>
                          {savedVersions[t.id] ? (
                            <p className="text-xs font-medium text-green-600">
                              ✓ {savedVersions[t.id]}으로 저장됨 — 시간표 생성 페이지에서 확인하세요
                            </p>
                          ) : (
                            <button
                              onClick={() => handleSaveVersion(t)}
                              disabled={savingId !== null || !isLoggedIn}
                              className="w-full py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 transition-colors"
                            >
                              {!isLoggedIn
                                ? '로그인 후 저장할 수 있어요'
                                : savingId === t.id
                                  ? '저장 중…'
                                  : '관심목록에 담고 버전으로 저장'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
            className="p-3 border-t border-gray-200 flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={busy ? '답변을 기다리는 중…' : '예: 금공강 시간표 짜줘'}
              disabled={busy}
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40 transition-colors"
            >
              전송
            </button>
          </form>
          </>
          )}
        </div>
      )}

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onSuccess={(auth) => { useAuthStore.getState().setAuth(auth); setShowAuth(false) }}
        />
      )}
    </>
  )
}
