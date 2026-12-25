import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { HiOutlineCheckCircle, HiOutlineExclamationCircle, HiX } from 'react-icons/hi'

const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), [])

  const notify = useCallback(
    (message, type = 'success') => {
      const id = ++nextId.current
      setToasts((list) => [...list.slice(-3), { id, message, type }])
      setTimeout(() => dismiss(id), type === 'error' ? 6000 : 3500)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        className="fixed bottom-6 right-6 z-[300] flex flex-col gap-3 w-[min(92vw,380px)]"
        role="status"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 40 }}
              className={`flex items-start gap-3 px-4 py-3 border bg-ink2/95 backdrop-blur shadow-lg text-sm ${
                t.type === 'error' ? 'border-red-400/50 text-red-100' : 'border-gold/40 text-ivory'
              }`}
            >
              {t.type === 'error' ? (
                <HiOutlineExclamationCircle className="text-red-300 text-lg shrink-0 mt-px" aria-hidden />
              ) : (
                <HiOutlineCheckCircle className="text-gold text-lg shrink-0 mt-px" aria-hidden />
              )}
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                onClick={() => dismiss(t.id)}
                className="text-ivory/50 hover:text-ivory shrink-0"
                aria-label="Dismiss notification"
              >
                <HiX />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
