import { useState } from 'react'
import { isMuted, setMuted } from './audio'

export default function SoundToggle() {
  const [muted, set] = useState(isMuted())
  return (
    <button
      className="sound-toggle"
      aria-label={muted ? 'Turn sound on' : 'Mute sound'}
      onClick={() => {
        setMuted(!muted)
        set(!muted)
      }}
    >
      {muted ? '🔇' : '🔊'}
    </button>
  )
}
