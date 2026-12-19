import { useEffect, useRef } from 'react'

interface Props {
  open: boolean
  /** Что именно подтверждает покупатель: состав и сумма. */
  summary: string
  /** Что в заказ не вошло. null, если вошло все. */
  excluded: string | null
  onConfirm: () => void
  onCancel: () => void
}

/** Окно перед подтверждением заказа. Нативный <dialog>: фокус и Esc работают сами. */
export function ConfirmDialog({ open, summary, excluded, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="confirm-title" onClose={onCancel}>
      <h2 id="confirm-title" className="dialog__title">Подтвердить заказ?</h2>
      <p className="dialog__text">{summary}</p>
      {excluded && <p className="dialog__note">{excluded}</p>}
      <p className="dialog__demo">Это прототип: подтверждение никуда не отправляется, меняется только состояние на странице.</p>
      <div className="dialog__actions">
        <button type="button" className="btn" onClick={onCancel}>Вернуться к предложению</button>
        <button type="button" className="btn btn--primary" onClick={onConfirm}>Подтверждаю</button>
      </div>
    </dialog>
  )
}
