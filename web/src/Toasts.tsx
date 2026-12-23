import { useEffect, useState } from 'react'
import { sfx } from './audio'
import { onToast } from './toast'
import type { Toast } from './toast'

/** One encouragement pop-up at a time, bottom centre. */
export default function Toasts() {
  const [t, setT] = useState<Toast | null>(null)
  useEffect(() => onToast((x) => { setT(x); sfx.sparkle() }), [])
  useEffect(() => {
    if (!t) return
    const id = setTimeout(() => setT(null), 4800)
    return () => clearTimeout(id)
  }, [t])
  return (
    <div className="toasts" role="status" aria-live="polite">
      {t && (
        <div key={t.id} className="toast">
          {t.text}
        </div>
      )}
    </div>
  )
}
