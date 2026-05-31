import client from './client'
import type { Course, CourseDetail, PageResponse } from '../types'

export interface FilterOptions {
  collegeMap: Record<string, string[]>
  courseTypes: string[]
  grades: string[]
  teachingMethods: string[]
  semesters: string[]
}

export const coursesApi = {
  getAll: (params?: {
    search?: string
    college?: string
    department?: string
    credits?: number
    courseType?: string
    grade?: string
    teachingMethod?: string
    semester?: string
    page?: number
    size?: number
  }) => client.get<PageResponse<Course>>('/courses', { params }).then((r) => r.data),

  getFilterOptions: () =>
    client.get<FilterOptions>('/courses/filters').then((r) => r.data),

  getById: (id: string) =>
    client.get<CourseDetail>(`/courses/${id}`).then((r) => r.data),
}
