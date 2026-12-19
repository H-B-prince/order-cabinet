import { useCallback, useEffect, useState } from 'react'
import { parseStage } from './domain/scenarios'
import type { Stage } from './domain/types'

const read = (): Stage => parseStage(window.location.hash.slice(1))

/**
 * Выбранное демо-состояние хранится в адресе (#confirmed), поэтому на него можно дать ссылку.
 * Адрес меняется через replaceState: переключение не копит историю,
 * и кнопка «Назад» в браузере не отменяет подтверждение заказа.
 */
export function useScenario(): [Stage, (stage: Stage) => void] {
  const [stage, setStage] = useState<Stage>(read)

  useEffect(() => {
    // Срабатывает, когда адрес поменяли руками или открыли другую ссылку в той же вкладке.
    const onChange = () => setStage(read())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const select = useCallback((next: Stage) => {
    window.history.replaceState(null, '', `#${next}`)
    setStage(next)
  }, [])

  return [stage, select]
}
