import { create } from 'zustand'

// The site soundtrack. It starts when a visitor taps the logo on the intro screen (that tap is the browser's
// permission to play sound), plays once through, and the speaker button in the header pauses or resumes it.
// `cue` counts intro starts, so the speaker button knows to pulse and show where to turn it off.
const TRACK = '/audio/ayetian-caricom.mp3'
let audio: HTMLAudioElement | null = null
const track = () => {
  if (!audio) {
    audio = new Audio(TRACK)
    audio.volume = 0.6
    audio.addEventListener('ended', () => useSound.setState({ on: false }))
  }
  return audio
}

export const useSound = create<{ on: boolean; cue: number; play: (o?: { cue?: boolean }) => void; stop: () => void }>()((set, get) => ({
  on: false,
  cue: 0,
  play: (o) => {
    const a = track()
    if (a.ended) a.currentTime = 0
    a.play().then(() => set(o?.cue ? { on: true, cue: get().cue + 1 } : { on: true })).catch(() => set({ on: false }))
  },
  stop: () => {
    audio?.pause()
    set({ on: false })
  },
}))
