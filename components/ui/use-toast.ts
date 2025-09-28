
"use client"

import { useCallback, useEffect, useState } from "react"
import { create } from "zustand"

type Toast = {
  id: string
  title?: string
  description?: string
  variant?: "default" | "destructive"
  duration?: number
  action?: React.ReactNode
}

type ToastStore = {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, "id">) => void
  dismissToast: (id: string) => void
}

const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (toast) =>
    set((state) => ({
      toasts: [
        ...state.toasts,
        { id: Math.random().toString(36).substr(2, 9), ...toast },
      ],
    })),
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}))

export function useToast() {
  const { addToast, dismissToast } = useToastStore()

  const toast = useCallback(
    ({ title, description, variant = "default", duration = 5000, action }: Omit<Toast, "id">) => {
      addToast({ title, description, variant, duration, action })
    },
    [addToast]
  )

  return { toast, dismissToast }
}
