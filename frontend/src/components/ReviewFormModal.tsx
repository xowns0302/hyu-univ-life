import { useState } from 'react'
import type { ReviewCreatePayload } from '../types'
import { reviewsApi } from '../api/reviews'
import StarRating from './StarRating'

interface Props {
  courseId: string
  courseName: string
  onClose: () => void
  onSuccess: () => void
}

const ATTENDANCE_OPTIONS = [
  { value: 'OFFLINE_CHECKIN', label: '오프라인 출석체크' },
  { value: 'NAME_CALLING',    label: '이름 호명' },
  { value: 'QR_APP',          label: 'QR/앱 출석' },
  { value: 'ONLINE_SELF',     label: '온라인 자율' },
  { value: 'NONE',            label: '출석 없음' },
]

const WORKLOAD_OPTIONS = [
  { value: 'VERY_HEAVY', label: '매우 많음' },
  { value: 'HEAVY',      label: '많음' },
  { value: 'MODERATE',   label: '보통' },
  { value: 'LIGHT',      label: '적음' },
  { value: 'VERY_LIGHT', label: '매우 적음' },
]

const ASSIGNMENT_OPTIONS = [
  { value: 'VERY_HEAVY', label: '매우 많음' },
  { value: 'HEAVY',      label: '많음' },
  { value: 'MODERATE',   label: '보통' },
  { value: 'LIGHT',      label: '적음' },
  { value: 'NONE',       label: '없음' },
]

const GRADE_OPTIONS = [
  { value: 'A_PLUS', label: 'A+' }, { value: 'A_ZERO', label: 'A0' },
  { value: 'B_PLUS', label: 'B+' }, { value: 'B_ZERO', label: 'B0' },
  { value: 'C_PLUS', label: 'C+' }, { value: 'C_ZERO', label: 'C0' },
  { value: 'D', label: 'D' }, { value: 'F', label: 'F' },
]

const defaultForm: ReviewCreatePayload = {
  courseId: '',
  reviewText: '',
  satisfaction: 0,
  expectedGrade: '',
  attendancePattern: '',
  workload: '',
  difficulty: 0,
  achievement: 0,
  teachingQuality: 0,
  assignmentAmount: '',
  recommended: true,
}

export default function ReviewFormModal({ courseId, courseName, onClose, onSuccess }: Props) {
  const [form, setForm] = useState<ReviewCreatePayload>({ ...defaultForm, courseId })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = <K extends keyof ReviewCreatePayload>(key: K, val: ReviewCreatePayload[K]) =>
    setForm((f) => ({ ...f, [key]: val }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.satisfaction) { setError('강의 만족도를 선택해주세요.'); return }
    if (!form.expectedGrade) { setError('학점 기대 수준을 선택해주세요.'); return }
    if (!form.attendancePattern) { setError('출석 패턴을 선택해주세요.'); return }
    if (!form.workload) { setError('학습량을 선택해주세요.'); return }
    if (!form.difficulty) { setError('난이도를 선택해주세요.'); return }
    if (!form.achievement) { setError('성취감을 선택해주세요.'); return }
    if (!form.teachingQuality) { setError('강의력을 선택해주세요.'); return }
    if (!form.assignmentAmount) { setError('과제량을 선택해주세요.'); return }

    setError('')
    setLoading(true)
    try {
      await reviewsApi.create(form)
      onSuccess()
      onClose()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setError(msg || '오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl my-4">
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold">{courseName} 리뷰 작성</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-5">
          {/* 강의 리뷰 텍스트 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">강의 리뷰 <span className="text-gray-400 font-normal">(선택)</span></label>
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="강의에 대한 자유로운 후기를 작성해주세요."
              value={form.reviewText}
              onChange={(e) => set('reviewText', e.target.value)}
            />
          </div>

          {/* 별점 항목들 */}
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: '강의 만족도 *', key: 'satisfaction' as const },
              { label: '난이도 *',      key: 'difficulty' as const },
              { label: '성취감 *',      key: 'achievement' as const },
              { label: '강의력 *',      key: 'teachingQuality' as const },
            ].map(({ label, key }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                <StarRating value={form[key] as number} onChange={(v) => set(key, v)} size="lg" />
              </div>
            ))}
          </div>

          {/* 선택형 항목들 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">학점 기대 수준 *</label>
              <select className="select" value={form.expectedGrade} onChange={(e) => set('expectedGrade', e.target.value)} required>
                <option value="">선택</option>
                {GRADE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">출석 패턴 *</label>
              <select className="select" value={form.attendancePattern} onChange={(e) => set('attendancePattern', e.target.value)} required>
                <option value="">선택</option>
                {ATTENDANCE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">학습량 *</label>
              <select className="select" value={form.workload} onChange={(e) => set('workload', e.target.value)} required>
                <option value="">선택</option>
                {WORKLOAD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">과제량 *</label>
              <select className="select" value={form.assignmentAmount} onChange={(e) => set('assignmentAmount', e.target.value)} required>
                <option value="">선택</option>
                {ASSIGNMENT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {/* 추천 여부 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">강의 추천 여부 *</label>
            <div className="flex gap-3">
              {[{ val: true, label: '👍 추천함' }, { val: false, label: '👎 비추천' }].map(({ val, label }) => (
                <button
                  key={String(val)}
                  type="button"
                  onClick={() => set('recommended', val)}
                  className={`flex-1 py-2.5 rounded-lg border-2 text-sm font-medium transition-colors ${
                    form.recommended === val
                      ? val ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-red-400 bg-red-50 text-red-600'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">취소</button>
            <button type="submit" className="btn-primary flex-1" disabled={loading}>
              {loading ? '제출 중...' : '리뷰 등록'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
