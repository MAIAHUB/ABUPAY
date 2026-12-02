'use client'

/**
 * "Money in" cue — a real money-counter sound (MP3, works incl. iOS). Plays at full volume.
 * We play only the LAST TAIL_SECONDS of the clip (the back half → natural end), not the start,
 * so it lands on the satisfying tail of the count. Falls back to a synth chime if the browser
 * can't play it (autoplay blocked, etc.).
 *
 * Alternatives in /public/sounds (swap MONEY_SOUND to audition):
 *   /sounds/money-counter.mp3   (bill-counter machine — default)
 *   /sounds/cash-counter.mp3    (cash-counter machine, shorter)
 *   /sounds/counting-money.mp3  (hand-counting notes)
 */
const MONEY_SOUND = '/sounds/money-counter.mp3'
const TAIL_SECONDS = 3.4 // play the final 3.4s, ending at the clip's natural end

export function playKaching() {
  try {
    const audio = new Audio(MONEY_SOUND)
    audio.volume = 1.0 // maximum (device/system volume is the only ceiling above this)
    const start = () => {
      // Seek to (end - TAIL_SECONDS) so we hear the tail, not the start, then play to the end.
      if (isFinite(audio.duration) && audio.duration > TAIL_SECONDS) {
        audio.currentTime = audio.duration - TAIL_SECONDS
      }
      const p = audio.play()
      if (p && typeof p.then === 'function') p.catch(() => synthChime())
    }
    if (audio.readyState >= 1 /* HAVE_METADATA */) start()
    else audio.addEventListener('loadedmetadata', start, { once: true })
  } catch {
    synthChime()
  }
}

/** Fallback: a short rising two-note chime via the Web Audio API (no asset needed). */
function synthChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    for (const { f, t } of [{ f: 880, t: 0 }, { f: 1318.5, t: 0.11 }]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      gain.gain.setValueAtTime(0.0001, now + t)
      gain.gain.exponentialRampToValueAtTime(0.3, now + t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.35)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + t)
      osc.stop(now + t + 0.4)
    }
    setTimeout(() => ctx.close().catch(() => {}), 1200)
  } catch {
    /* ignore */
  }
}
