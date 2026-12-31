import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react'
import '../styles/MasterModal.css'

type MasterModalProps = {
  title: string
  onClose: () => void
  children: ReactNode
}

export default function MasterModal({ title, onClose, children }: MasterModalProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const dialog = dialogRef.current
    const focusable =
      dialog?.querySelector<HTMLElement>('input') ??
      dialog?.querySelector<HTMLElement>('button')
    focusable?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCloseRef.current()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus()
      }
    }
  }, [])

  return (
    <div className="master-modal-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        className="master-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="master-modal-header">
          <h2 className="master-modal-title" id={titleId}>
            {title}
          </h2>
          <button
            type="button"
            className="master-modal-close"
            aria-label="閉じる"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ModalDeleteButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="master-modal-delete" onClick={onClick}>
      削除
    </button>
  )
}

type MasterNameFormProps = {
  label: string
  placeholder: string
  value: string
  error: string | null
  submitLabel: string
  onChange: (value: string) => void
  onSubmit: () => void
}

export function MasterNameForm({
  label,
  placeholder,
  value,
  error,
  submitLabel,
  onChange,
  onSubmit,
}: MasterNameFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form className="master-name-form" onSubmit={handleSubmit}>
      <label className="master-field">
        <span className="visually-hidden">{label}</span>
        <input
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {error !== null && <p className="master-form-error">{error}</p>}
      <button type="submit" className="master-btn master-btn-save">
        {submitLabel}
      </button>
    </form>
  )
}
