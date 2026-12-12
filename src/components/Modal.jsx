// Modal: componente reutilizable de diálogo (Etapa 8; accesibilidad en la 9).
// Lo usan el formulario de creación/edición y las confirmaciones de
// eliminar/restablecer. Se cierra con la tecla Escape, con el botón ✕ o
// haciendo clic fuera del diálogo; nunca con confirm() del navegador.
// Accesibilidad: al abrirse el foco va al propio diálogo, el scroll del fondo
// se bloquea, el recorrido con Tab queda atrapado dentro del modal y, al
// cerrarse, el foco vuelve al elemento que lo abrió.
import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export default function Modal({ title, onClose, children }) {
  const dialogRef = useRef(null)
  const previouslyFocused = useRef(null)

  useEffect(() => {
    // Guarda el elemento que abrió el modal para devolverle el foco al cierre
    previouslyFocused.current = document.activeElement
    dialogRef.current?.focus()

    // Bloquea el scroll de la página mientras el modal está abierto
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      // Trampa de foco: Tab y Shift+Tab ciclan dentro del diálogo
      if (event.key !== 'Tab') return
      const focusable = dialogRef.current?.querySelectorAll(
        'button, [href], input, select, textarea',
      )
      if (!focusable || focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused.current?.focus?.()
    }
  }, [onClose])

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        // Solo cierra si el clic cae en el fondo, no dentro del diálogo
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <div className="modal__header">
          <h2 className="modal__title">{title}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
