import { useState, useEffect, useRef, useCallback } from 'react'

export function useTimer(initialSeconds, onExpire) {
  const [timeLeft,  setTimeLeft]  = useState(initialSeconds)
  const [isRunning, setIsRunning] = useState(false)
  const intervalRef = useRef(null)
  const onExpireRef = useRef(onExpire)

  useEffect(() => { onExpireRef.current = onExpire }, [onExpire])

  useEffect(() => {
    if (!isRunning) return
    intervalRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(intervalRef.current)
          setIsRunning(false)
          onExpireRef.current?.()
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(intervalRef.current)
  }, [isRunning])

  const start = useCallback(() => setIsRunning(true),  [])
  const pause = useCallback(() => setIsRunning(false), [])
  const reset = useCallback((s = initialSeconds) => {
    clearInterval(intervalRef.current)
    setIsRunning(false)
    setTimeLeft(s)
  }, [initialSeconds])

  const pct = Math.round((timeLeft / initialSeconds) * 100)
  return { timeLeft, isRunning, start, pause, reset, pct }
}
