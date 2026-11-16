// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useTransientFlag } from '../../src/renderer/src/lib/use-transient-flag'

afterEach(() => vi.useRealTimers())

describe('useTransientFlag', () => {
  it('is true for the given time, then false again', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useTransientFlag(2000))
    expect(result.current[0]).toBe(false)
    act(() => result.current[1]())
    expect(result.current[0]).toBe(true)
    act(() => void vi.advanceTimersByTime(2000))
    expect(result.current[0]).toBe(false)
  })

  it('re-triggering restarts the timer', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useTransientFlag(1000))
    act(() => result.current[1]())
    act(() => void vi.advanceTimersByTime(800))
    act(() => result.current[1]())
    act(() => void vi.advanceTimersByTime(800))
    expect(result.current[0]).toBe(true)
    act(() => void vi.advanceTimersByTime(300))
    expect(result.current[0]).toBe(false)
  })

  it('clears its timer on unmount (nothing is left pending)', () => {
    vi.useFakeTimers()
    const { result, unmount } = renderHook(() => useTransientFlag(2000))
    act(() => result.current[1]())
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
