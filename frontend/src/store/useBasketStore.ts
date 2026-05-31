import { create } from 'zustand'
import type { BasketItem } from '../types'

interface BasketState {
  items: BasketItem[]
  setItems: (items: BasketItem[]) => void
  addItem: (item: BasketItem) => void
  removeItem: (courseId: string) => void
  reorderItems: (newItems: BasketItem[]) => void
  isInBasket: (courseId: string) => boolean
  count: () => number
}

export const useBasketStore = create<BasketState>((set, get) => ({
  items: [],
  setItems: (items) => set({ items }),
  addItem: (item) => set((s) => ({ items: [...s.items, item] })),
  removeItem: (courseId) =>
    set((s) => ({ items: s.items.filter((i) => i.course.id !== courseId) })),
  reorderItems: (newItems) => set({ items: newItems }),
  isInBasket: (courseId) => get().items.some((i) => i.course.id === courseId),
  count: () => get().items.length,
}))
