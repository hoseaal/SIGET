import { useCallback, useEffect, useRef, useState } from 'react'

export default function useResource (loader, deps = [], { immediate = true, onError } = {}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(immediate)
  const [error, setError] = useState(null)
  const loaderRef = useRef(loader)
  const onErrorRef = useRef(onError)
  const mounted = useRef(true)

  loaderRef.current = loader
  onErrorRef.current = onError

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const reload = useCallback(async () => {
    if (mounted.current) {
      setLoading(true)
      setError(null)
    }

    try {
      const result = await loaderRef.current()
      if (mounted.current) setData(result)
      return result
    } catch (err) {
      if (mounted.current) setError(err)
      if (onErrorRef.current) onErrorRef.current(err)
      return null
    } finally {
      if (mounted.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!immediate) return
    reload()
  }, deps)

  return { data, loading, error, reload, setData }
}
