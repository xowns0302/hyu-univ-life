import client from './client'
import type { TimetableResult, WizardGenerateResponse } from '../types'

export interface WizardGenerateRequest {
  mandatoryCourseIds: string[]
  groups: string[][]
  maxResults: number
}

export const timetableApi = {
  generate: () =>
    client.post<TimetableResult>('/timetable/generate').then((r) => r.data),

  wizardGenerate: (req: WizardGenerateRequest) =>
    client.post<WizardGenerateResponse>('/timetable/wizard', req).then((r) => r.data),
}
