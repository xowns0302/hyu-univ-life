import { create } from 'zustand'
import type { Course, PageResponse } from '../types'

export interface CourseSearchDraft {
  search: string
  college: string
  department: string
  credits: number | ''
  courseType: string
  grade: string
  teachingMethod: string
  semester: string
}

export interface CommittedSearch extends CourseSearchDraft {
  page: number
}

const emptyDraft: CourseSearchDraft = {
  search: '', college: '', department: '', credits: '',
  courseType: '', grade: '', teachingMethod: '', semester: '',
}

interface CourseSearchState {
  draft: CourseSearchDraft
  committed: CommittedSearch | null
  data: PageResponse<Course> | null
  /** committed를 JSON.stringify한 값 — data가 어떤 committed 조건의 결과인지 식별해서
   *  뒤로가기로 페이지가 재마운트될 때 동일 조건이면 재조회를 건너뛴다. */
  dataKey: string | null
  setDraft: (patch: Partial<CourseSearchDraft>) => void
  setCommitted: (committed: CommittedSearch | null) => void
  setData: (data: PageResponse<Course> | null, key: string | null) => void
  reset: () => void
}

export const useCourseSearchStore = create<CourseSearchState>((set) => ({
  draft: emptyDraft,
  committed: null,
  data: null,
  dataKey: null,
  setDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
  setCommitted: (committed) => set({ committed }),
  setData: (data, key) => set({ data, dataKey: key }),
  reset: () => set({ draft: emptyDraft, committed: null, data: null, dataKey: null }),
}))
