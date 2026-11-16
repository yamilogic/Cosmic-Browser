import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * A boolean that turns true for `ms` milliseconds (e.g. "Copied!" feedback). The timer is cleared on
 * unmount and on re-trigger, so it can never fire after the component is gone.
 */
export function useTransientFlag(ms: number): [boolean, () => void] {
  const [on, setOn] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    []
  )
  const flash = useCallback((): void => {
    setOn(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setOn(false), ms)
  }, [ms])
  return [on, flash]
}
