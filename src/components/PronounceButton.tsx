import { useState } from 'react'
import { SpeakerIcon } from './Icons'
import { pronounce, speechSupported } from '../lib/speech'

export default function PronounceButton({ text, ipa, size = 'md' }: { text: string; ipa?: string; size?: 'sm' | 'md' }) {
  const [speaking, setSpeaking] = useState(false)
  const [unsupported, setUnsupported] = useState(false)
  const onClick = () => {
    if (!speechSupported()) {
      setUnsupported(true)
      return
    }
    setSpeaking(true)
    pronounce(text, () => setSpeaking(false))
    // safety reset if the browser never fires onend
    window.setTimeout(() => setSpeaking(false), 4000)
  }
  const sm = size === 'sm'
  return (
    <button
      type="button"
      onClick={onClick}
      title={unsupported ? 'Speech is not supported in this browser' : `Hear “${text}” in English`}
      aria-label={`Pronounce ${text} in English`}
      className={`group inline-flex items-center gap-2 rounded-full ring-1 transition ${
        speaking ? 'bg-ice/15 text-ice ring-ice/60' : 'text-muted ring-white/15 hover:text-starlight hover:ring-ice/50'
      } ${sm ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm'}`}
    >
      <span className="relative">
        <SpeakerIcon size={sm ? 14 : 16} />
        {speaking && <span className="absolute -inset-1.5 animate-ping rounded-full bg-ice/30" />}
      </span>
      {ipa && <span className="font-serif text-[1.05em] italic tracking-wide">{ipa}</span>}
      {unsupported && <span className="text-[10px] text-[#ff9ad5]">no audio</span>}
    </button>
  )
}
