import client from './client'
import type { BasketItem } from '../types'

export const basketApi = {
  getAll: () =>
    client.get<BasketItem[]>('/basket').then((r) => r.data),

  add: (courseId: string) =>
    client.post<BasketItem>('/basket', { courseId }).then((r) => r.data),

  reorder: (groups: string[][]) =>
    client.patch('/basket/reorder', { groups }),

  remove: (courseId: string) =>
    client.delete(`/basket/${courseId}`),
}
