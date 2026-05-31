import client from './client'
import type { PageResponse, Review, ReviewCreatePayload } from '../types'

export const reviewsApi = {
  getByCourse: (courseId: string, page = 0, size = 10) =>
    client.get<PageResponse<Review>>(`/courses/${courseId}/reviews`, { params: { page, size } }).then((r) => r.data),

  create: (payload: ReviewCreatePayload) =>
    client.post<Review>('/reviews', payload).then((r) => r.data),
}
