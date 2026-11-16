import { useEffect } from 'react'
import { create } from 'zustand'

/**
 * Is a top-bar dropdown (profile / card / look) open? The native Slack/Teams/WhatsApp view is a
 * separate OS-level surface that paints ABOVE DOM menus, so while a menu is open the app must hide
 * it (otherwise the menu rows overlapping the view cannot be clicked) and restore it afterwards.
 */
export const useTopbarMenuStore = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open })
}))

/** Called by the top bar with "any dropdown open"; clears the flag when it closes or unmounts. */
export function useReportTopbarMenuOpen(open: boolean): void {
  useEffect(() => {
    useTopbarMenuStore.getState().setOpen(open)
    return () => useTopbarMenuStore.getState().setOpen(false)
  }, [open])
}
