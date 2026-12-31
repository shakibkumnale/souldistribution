// Inspired by react-hot-toast library
import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { Toast, ToastTitle, ToastDescription, ToastClose, ToastProvider, ToastViewport } from "@/components/ui/toast"
import { REDUCED_FADE, SPRING_SNAPPY } from "@/lib/motion"

const TOAST_LIMIT = 4
const TOAST_REMOVE_DELAY = 4500
const TOAST_DEDUPE_WINDOW_MS = 3000
const recentToastKeys = new Map()

const VARIANT_STYLES = {
  default: 'border-[var(--cb-line)] text-[var(--cb-text)]',
  destructive: 'border-[var(--cb-down)]/30 text-[var(--cb-text)]',
  warning: 'border-[var(--cb-warn)]/35 text-[var(--cb-text)]',
  success: 'border-[var(--cb-up)]/35 text-[var(--cb-text)]',
}

const VARIANT_DOT_COLORS = {
  destructive: 'bg-[var(--cb-down)]',
  warning: 'bg-[var(--cb-warn)]',
  success: 'bg-[var(--cb-up)]',
}

export const toastActionTypes = {
  ADD_TOAST: "ADD_TOAST",
  UPDATE_TOAST: "UPDATE_TOAST",
  DISMISS_TOAST: "DISMISS_TOAST",
  REMOVE_TOAST: "REMOVE_TOAST",
}

let count = 0

function genId() {
  count = (count + 1) % Number.MAX_VALUE
  return count.toString()
}

const toastTimeouts = new Map()

const addToRemoveQueue = (toastId) => {
  if (toastTimeouts.has(toastId)) {
    return
  }

  const timeout = setTimeout(() => {
    toastTimeouts.delete(toastId)
    dispatch({
      type: toastActionTypes.REMOVE_TOAST,
      payload: toastId,
    })
  }, TOAST_REMOVE_DELAY)

  toastTimeouts.set(toastId, timeout)
}

export const reducer = (state, action) => {
  switch (action.type) {
    case toastActionTypes.ADD_TOAST:
      return {
        ...state,
        toasts: [action.payload, ...state.toasts].slice(0, TOAST_LIMIT),
      }

    case toastActionTypes.UPDATE_TOAST:
      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === action.payload.id ? { ...t, ...action.payload.toast } : t
        ),
      }

    case toastActionTypes.DISMISS_TOAST: {
      const { toastId } = action.payload

      if (toastId) {
        addToRemoveQueue(toastId)
      } else {
        state.toasts.forEach((toast) => {
          addToRemoveQueue(toast.id)
        })
      }

      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === toastId || toastId === undefined
            ? {
                ...t,
                open: false,
              }
            : t
        ),
      }
    }
    case toastActionTypes.REMOVE_TOAST:
      if (action.payload === undefined) {
        return {
          ...state,
          toasts: [],
        }
      }
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.payload),
      }
    default:
      return state
  }
}

const listeners = []

let memoryState = { toasts: [] }

function dispatch(action) {
  memoryState = reducer(memoryState, action)
  listeners.forEach((listener) => {
    listener(memoryState)
  })
}

function toast({
  title,
  description,
  action,
  duration = 4500,
  variant = 'default',
  dedupeKey,
  dedupeWindowMs = TOAST_DEDUPE_WINDOW_MS,
  ...props
}) {
  const effectiveDedupeKey =
    dedupeKey ??
    (variant === 'destructive' || variant === 'warning'
      ? `${variant}|${String(title || '')}|${String(description || '')}`
      : null)

  if (effectiveDedupeKey) {
    const now = Date.now()
    for (const [k, ts] of recentToastKeys.entries()) {
      if (now - ts > dedupeWindowMs * 4) recentToastKeys.delete(k)
    }
    const lastTs = recentToastKeys.get(effectiveDedupeKey)
    if (lastTs && now - lastTs < dedupeWindowMs) {
      return { id: null, deduped: true, dismiss: () => {}, update: () => {} }
    }
    recentToastKeys.set(effectiveDedupeKey, now)
  }

  const id = genId()

  const update = (nextProps) =>
    dispatch({
      type: toastActionTypes.UPDATE_TOAST,
      payload: {
        id,
        toast: { ...nextProps },
      },
    })
  const dismiss = () => dispatch({
    type: toastActionTypes.DISMISS_TOAST,
    payload: { toastId: id }
  })

  dispatch({
    type: toastActionTypes.ADD_TOAST,
    payload: {
      id,
      open: true,
      title,
      description,
      action,
      duration,
      variant,
      onOpenChange: (open) => {
        if (!open) dismiss()
      },
      ...props,
    },
  })

  if (duration > 0 && duration !== Infinity) {
    setTimeout(dismiss, duration)
  }

  return {
    id,
    deduped: false,
    dismiss,
    update,
  }
}

function useToast() {
  const [state, setState] = React.useState(memoryState)

  React.useEffect(() => {
    listeners.push(setState)
    return () => {
      const index = listeners.indexOf(setState)
      if (index > -1) {
        listeners.splice(index, 1)
      }
    }
  }, [])

  return {
    ...state,
    toast,
    dismiss: (toastId) => dispatch({
      type: toastActionTypes.DISMISS_TOAST,
      payload: { toastId },
    }),
  }
}

export function Toaster() {
  const { toasts } = useToast()
  const reduced = useReducedMotion()

  return (
    <ToastProvider duration={4500}>
      <AnimatePresence mode="popLayout" initial={false}>
        {toasts.filter((t) => t.open !== false).map(function ({ id, title, description, action, variant = 'default', ...props }) {
          const dotColor = VARIANT_DOT_COLORS[variant]
          return (
            <motion.div
              key={id}
              layout={!reduced}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0, transition: REDUCED_FADE } : { opacity: 0, x: 24, scale: 0.96, transition: { duration: 0.16 } }}
              transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
              className="w-full"
            >
              <Toast
                {...props}
                variant="default"
                className={`cb-float rounded-2xl ${VARIANT_STYLES[variant] || VARIANT_STYLES.default} data-[state=open]:animate-none data-[state=closed]:animate-none`}
              >
                <div className="flex items-start gap-2.5 pr-4">
                  {dotColor ? (
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotColor}`}
                      aria-hidden="true"
                    />
                  ) : null}
                  <div className="grid gap-1">
                    {title && <ToastTitle>{title}</ToastTitle>}
                    {description && (
                      <ToastDescription className="cb-muted">{description}</ToastDescription>
                    )}
                  </div>
                </div>
                {action}
                <ToastClose className="cb-faint hover:text-[var(--cb-text)]" />
              </Toast>
            </motion.div>
          )
        })}
      </AnimatePresence>
      <ToastViewport className="gap-2.5" />
    </ToastProvider>
  )
}

export { useToast, toast }
export function __resetToastDedupeForTests() {
  recentToastKeys.clear()
}
