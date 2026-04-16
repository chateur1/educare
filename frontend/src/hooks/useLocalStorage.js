import { useState, useCallback, useRef } from 'react'

export function useLocalStorage(key, initialValue) {
  const keyRef = useRef(key)   // FIX: stable ref so setValue doesn't re-create on every render

  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = localStorage.getItem(key)
      return item !== null ? JSON.parse(item) : initialValue
    } catch {
      return initialValue
    }
  })

  // FIX: keyRef instead of key in deps — prevents infinite re-render when key is stable
  const setValue = useCallback((value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value
      setStoredValue(valueToStore)
      localStorage.setItem(keyRef.current, JSON.stringify(valueToStore))
    } catch (error) {
      console.error('[useLocalStorage] write error:', error)
    }
  }, [storedValue])   // storedValue needed for functional updates

  const removeValue = useCallback(() => {
    try {
      localStorage.removeItem(keyRef.current)
      setStoredValue(initialValue)
    } catch {}
  }, [initialValue])

  return [storedValue, setValue, removeValue]
}
