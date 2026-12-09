// English pronunciation using the browser's built-in speech synthesis.

let cachedVoice: SpeechSynthesisVoice | null = null

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  if (cachedVoice) return cachedVoice
  const voices = window.speechSynthesis.getVoices()
  const preferred = ['Google US English', 'Samantha', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira', 'Daniel', 'Google UK English Female']
  cachedVoice =
    voices.find((v) => preferred.some((p) => v.name.includes(p))) ??
    voices.find((v) => v.lang === 'en-US') ??
    voices.find((v) => v.lang.startsWith('en')) ??
    null
  return cachedVoice
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null
    pickVoice()
  }
}

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window

/** Speak a name in English. Returns false when speech synthesis is unavailable. */
export function pronounce(text: string, onEnd?: () => void): boolean {
  if (!speechSupported()) return false
  const synth = window.speechSynthesis
  synth.cancel()
  // Spoken form: expand a few symbols that voices read badly
  const spoken = text.replace('*', ' star').replace('–', ' ').replace("'s", 's')
  const u = new SpeechSynthesisUtterance(spoken)
  const voice = pickVoice()
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? 'en-US'
  u.rate = 0.82
  u.pitch = 1
  u.onend = () => onEnd?.()
  u.onerror = () => onEnd?.()
  synth.speak(u)
  return true
}
