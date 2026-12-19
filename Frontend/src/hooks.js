import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

/** Загружает данные по пути API и перезагружает при смене deps. */
export function useApi(path, params, deps = []) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const key = JSON.stringify(params || {})

  const reload = useCallback(() => {
    if (!path) return Promise.resolve()
    setLoading(true)
    return api(path, { params: JSON.parse(key) })
      .then((d) => { setData(d); setError(null) })
      .catch(setError)
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key, ...deps])

  useEffect(() => { reload() }, [reload])

  return { data, error, loading, reload, setData }
}
