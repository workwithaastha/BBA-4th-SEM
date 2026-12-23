import { useEffect, useState } from 'react'
import { isMuted, setMuted } from './audio'
import Icon from './Icon'

/** Top-right tools: full screen and sound on/off (stays in sync when Focus mode mutes). */
export default function SoundToggle() {
  const [muted, set] = useState(isMuted())
  const [full, setFull] = useState(false)
  useEffect(() => {
    const m = () => set(isMuted())
    const f = () => setFull(!!document.fullscreenElement)
    window.addEventListener('mutechange', m)
    document.addEventListener('fullscreenchange', f)
    return () => {
      window.removeEventListener('mutechange', m)
      document.removeEventListener('fullscreenchange', f)
    }
  }, [])
  const canFull = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen
  return (
    <div className="top-tools">
      {canFull && (
        <button
          className="sound-toggle"
          aria-label={full ? 'Exit full screen' : 'Full screen'}
          title={full ? 'Exit full screen' : 'Full screen'}
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen()
            else void document.documentElement.requestFullscreen().catch(() => {})
          }}
        >
          <Icon name={full ? 'shrink' : 'expand'} size={20} />
        </button>
      )}
      <button className="sound-toggle" aria-label={muted ? 'Turn sound on' : 'Mute sound'} title={muted ? 'Sound off' : 'Sound on'} onClick={() => setMuted(!muted)}>
        <Icon name={muted ? 'mute' : 'volume'} size={20} />
      </button>
    </div>
  )
}
