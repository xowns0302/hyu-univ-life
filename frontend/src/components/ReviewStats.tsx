import type { ReviewStats } from '../types'
import { ATTENDANCE_LABELS, WORKLOAD_LABELS, ASSIGNMENT_LABELS, GRADE_LABELS } from '../types'
import StarRating from './StarRating'

interface Props { stats: ReviewStats }

function Bar({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-28 text-gray-600 text-right flex-shrink-0">{label}</span>
      <div className="flex-1 bg-gray-100 rounded-full h-2">
        <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-8 text-gray-500 text-xs">{value}명</span>
    </div>
  )
}

function RatingStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-2xl font-bold text-gray-900">{value.toFixed(1)}</span>
      <StarRating value={Math.round(value)} size="sm" />
    </div>
  )
}

export default function ReviewStats({ stats }: Props) {
  if (stats.totalReviews === 0) {
    return <p className="text-gray-400 text-sm text-center py-6">아직 작성된 리뷰가 없습니다.</p>
  }

  const recPct = Math.round((stats.recommendedCount / stats.totalReviews) * 100)

  return (
    <div className="space-y-6">
      {/* 별점 통계 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <RatingStat label="강의 만족도" value={stats.avgSatisfaction} />
        <RatingStat label="강의력" value={stats.avgTeachingQuality} />
        <RatingStat label="난이도" value={stats.avgDifficulty} />
        <RatingStat label="성취감" value={stats.avgAchievement} />
      </div>

      {/* 추천 여부 */}
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-600 w-20">강의 추천</span>
        <div className="flex-1 bg-gray-100 rounded-full h-4 relative overflow-hidden">
          <div className="bg-blue-500 h-4 rounded-full transition-all" style={{ width: `${recPct}%` }} />
        </div>
        <span className="text-sm font-medium text-blue-600 w-12">{recPct}%</span>
        <span className="text-xs text-gray-400">({stats.recommendedCount}/{stats.totalReviews})</span>
      </div>

      {/* 출석 패턴 */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-2">출석 패턴</h4>
        <div className="space-y-1.5">
          {Object.entries(stats.attendancePatternDist).map(([k, v]) => (
            <Bar key={k} label={ATTENDANCE_LABELS[k] ?? k} value={v} total={stats.totalReviews} />
          ))}
        </div>
      </div>

      {/* 학습량 / 과제량 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">학습량</h4>
          <div className="space-y-1.5">
            {Object.entries(stats.workloadDist).map(([k, v]) => (
              <Bar key={k} label={WORKLOAD_LABELS[k] ?? k} value={v} total={stats.totalReviews} />
            ))}
          </div>
        </div>
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">과제량</h4>
          <div className="space-y-1.5">
            {Object.entries(stats.assignmentAmountDist).map(([k, v]) => (
              <Bar key={k} label={ASSIGNMENT_LABELS[k] ?? k} value={v} total={stats.totalReviews} />
            ))}
          </div>
        </div>
      </div>

      {/* 학점 기대 수준 */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-2">학점 기대 수준</h4>
        <div className="space-y-1.5">
          {Object.entries(stats.expectedGradeDist).map(([k, v]) => (
            <Bar key={k} label={GRADE_LABELS[k] ?? k} value={v} total={stats.totalReviews} />
          ))}
        </div>
      </div>
    </div>
  )
}
