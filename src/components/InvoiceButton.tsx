import { invoiceUrl } from '../api/orderApi'
import type { Invoice } from '../domain/types'

/** Обычная ссылка с атрибутом download: работает без JavaScript-обработчиков и на телефоне. */
export function InvoiceButton({ invoice, label, primary }: { invoice: Invoice; label: string; primary?: boolean }) {
  return (
    <a
      className={primary ? 'btn btn--primary' : 'btn'}
      href={invoiceUrl(invoice.filename)}
      download={`Счет-${invoice.number}.pdf`}
    >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 3v10m0 0 4-4m-4 4L6 9M4 16h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </a>
  )
}
