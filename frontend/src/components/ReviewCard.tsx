import type { Review } from '../types'
import { ATTENDANCE_LABELS, WORKLOAD_LABELS, ASSIGNMENT_LABELS, GRADE_LABELS } from '../types'
import StarRating from './StarRating'

interface Props { review: Review }

function Tag({ label }: { label: string }) {
  return <span className="badge bg-gray-100 text-gray-600">{label}</span>
}

export default function ReviewCard({ review }: Props) {
  const date = new Date(review.createdAt).toLocaleDateString('ko-KR')

  return (
    <div className="card space-y-3">
      <div className="flex justify-between items-start">
        <div>
          <span className="font-medium text-gray-900">{review.username}</span>
          <span className="text-xs text-gray-400 ml-2">{date}</span>
        </div>
        <div className="flex items-center gap-2">
          <StarRating value={review.satisfaction} size="sm" />
          <span className={`badge ${review.recommended ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-600'}`}>
            {review.recommended ? '추천' : '비추천'}
          </span>
        </div>
      </div>

      {review.reviewText && (
        <p className="text-sm text-gray-700 leading-relaxed">{review.reviewText}</p>
      )}

      <div className="flex flex-wrap gap-1.5 pt-1">
        {review.expectedGrade && <Tag label={`학점기대: ${GRADE_LABELS[review.expectedGrade] ?? review.expectedGrade}`} />}
        {review.attendancePattern && <Tag label={ATTENDANCE_LABELS[review.attendancePattern] ?? review.attendancePattern} />}
        {review.workload && <Tag label={`학습량: ${WORKLOAD_LABELS[review.workload] ?? review.workload}`} />}
        {review.assignmentAmount && <Tag label={`과제: ${ASSIGNMENT_LABELS[review.assignmentAmount] ?? review.assignmentAmount}`} />}
      </div>

      <div className="flex gap-4 text-xs text-gray-500 pt-1 border-t border-gray-50">
        <span>난이도 <span className="font-medium text-gray-700">{review.difficulty}/5</span></span>
        <span>강의력 <span className="font-medium text-gray-700">{review.teachingQuality}/5</span></span>
        <span>성취감 <span className="font-medium text-gray-700">{review.achievement}/5</span></span>
      </div>
    </div>
  )
}
