import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle, FaTimes } from 'react-icons/fa'

const ToastContext = createContext(null)

const DEFAULT_DURATION = 4000
const ERROR_DURATION = 6000

let nextId = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  const show = useCallback(
    (message, type, duration) => {
      const id = ++nextId
      const ms = duration ?? (type === 'error' ? ERROR_DURATION : DEFAULT_DURATION)
      setToasts((current) => [...current, { id, message, type }])
      if (ms > 0) setTimeout(() => dismiss(id), ms)
      return id
    },
    [dismiss],
  )

  const api = useMemo(
    () => ({
      success: (message, duration) => show(message, 'success', duration),
      error: (message, duration) => show(message, 'error', duration),
      info: (message, duration) => show(message, 'info', duration),
    }),
    [show],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map(({ id, message, type }) => (
          <div key={id} className={`toast toast--${type}`}>
            {type === 'success' && <FaCheckCircle className="toast-icon" />}
            {type === 'error' && <FaExclamationCircle className="toast-icon" />}
            {type === 'info' && <FaInfoCircle className="toast-icon" />}
            <span className="toast-message">{message}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => dismiss(id)}
              aria-label="Dismiss notification"
            >
              <FaTimes />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const api = useContext(ToastContext)
  if (!api) throw new Error('useToast must be used inside a ToastProvider')
  return api
}
