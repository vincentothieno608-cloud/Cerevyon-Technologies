import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { FaExclamationTriangle } from 'react-icons/fa'

const ConfirmContext = createContext(null)

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null)
  const resolverRef = useRef(null)

  const confirm = useCallback((options = {}) => {
    const {
      title = 'Are you sure?',
      message = '',
      confirmLabel = 'Confirm',
      cancelLabel = 'Cancel',
      danger = false,
    } = typeof options === 'string' ? { message: options } : options
    return new Promise((resolve) => {
      resolverRef.current = resolve
      setRequest({ title, message, confirmLabel, cancelLabel, danger })
    })
  }, [])

  const settle = useCallback((result) => {
    setRequest(null)
    const resolve = resolverRef.current
    resolverRef.current = null
    if (resolve) resolve(result)
  }, [])

  const api = useMemo(() => ({ confirm }), [confirm])

  return (
    <ConfirmContext.Provider value={api}>
      {children}
      {request && (
        <div className="confirm-overlay" onClick={() => settle(false)}>
          <div
            className="confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="confirm-title" className="confirm-title">
              {request.danger && <FaExclamationTriangle className="confirm-icon" />}
              {request.title}
            </h3>
            {request.message && <p className="confirm-message">{request.message}</p>}
            <div className="confirm-actions">
              <button type="button" className="confirm-cancel" onClick={() => settle(false)}>
                {request.cancelLabel}
              </button>
              <button
                type="button"
                className={request.danger ? 'confirm-danger' : 'confirm-ok'}
                onClick={() => settle(true)}
                autoFocus
              >
                {request.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const api = useContext(ConfirmContext)
  if (!api) throw new Error('useConfirm must be used inside a ConfirmProvider')
  return api
}
