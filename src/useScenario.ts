import { useCallback, useEffect, useState } from 'react'
import { findScenario } from './domain/scenarios'
import type { Stage } from './domain/types'

const read = (): Stage => findScenario(window.location.hash.slice(1)).id

/** Выбранное демо-состояние хранится в адресе (#confirmed), поэтому на него можно дать ссылку. */
export function useScenario(): [Stage, (id: Stage) => void] {
  const [id, setId] = useState<Stage>(read)

  useEffect(() => {
    const onChange = () => setId(read())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const select = useCallback((next: Stage) => {
    window.location.hash = next
  }, [])

  return [id, select]
}
