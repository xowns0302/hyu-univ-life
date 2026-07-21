export interface WizardResultCourse {
  id: string
  name: string
  professor: string | null
  credits: number | null
  schedule: string
}

export interface WizardResultTimetable {
  id: string
  totalCredits: number
  idleMinutes: number
  groupsIncluded: string
  excludedGroupIndexes: number[]
  courses: WizardResultCourse[]
}

export type AgentEvent =
  | { type: 'text'; text: string }
  | { type: 'tool_call'; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; name: string; is_error: boolean; summary: string }
  | { type: 'wizard_result'; timetables: WizardResultTimetable[] }
  | { type: 'done' }
  | { type: 'error'; message: string }

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export async function streamChat(
  messages: ChatMessage[],
  onEvent: (e: AgentEvent) => void,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch('/agent/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
    signal,
  })
  if (!res.ok || !res.body) {
    onEvent({ type: 'error', message: `에이전트 서버 오류 (${res.status})` })
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let idx
    while ((idx = buffer.indexOf('\n\n')) >= 0) {
      const chunk = buffer.slice(0, idx).trim()
      buffer = buffer.slice(idx + 2)
      if (chunk.startsWith('data: ')) {
        try {
          onEvent(JSON.parse(chunk.slice(6)) as AgentEvent)
        } catch {
          // 잘린 JSON은 무시
        }
      }
    }
  }
}
