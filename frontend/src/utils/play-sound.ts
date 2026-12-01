let currentSound: HTMLAudioElement | null = null

const soundCache = new Map<string, HTMLAudioElement>()

export function playSound(soundSrc: string, soundOn = true, volume = 0.1) {
  if (!soundOn) return

  if (currentSound) {
    currentSound.pause()
    currentSound.currentTime = 0
  }

  let sound = soundCache.get(soundSrc)
  if (!sound) {
    sound = new Audio(soundSrc)
    sound.preload = "auto"
    soundCache.set(soundSrc, sound)
  }

  sound.volume = volume
  currentSound = sound
  void sound.play().catch(() => { })
}
