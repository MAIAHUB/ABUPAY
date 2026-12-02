'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, ScanFace, CheckCircle2, AlertTriangle, X } from 'lucide-react'
import { LIVENESS_THRESHOLD } from '@/lib/kyc/constants'

type Phase = 'init' | 'loading' | 'scanning' | 'captured' | 'error'

export interface LivenessResult {
  selfieDataUrl: string
  score: number // 0..1
}

/**
 * Passive face-liveness capture using @vladmandic/human (MIT, on-device).
 * Loads models from a CDN (override with NEXT_PUBLIC_HUMAN_MODELS). On-device only —
 * the selfie frame and score are returned to the parent; nothing is uploaded here.
 *
 * Renders a full-screen immersive camera (like the QR scanner): auto-starts on mount,
 * with a centered round viewfinder. Pass `onClose` to show a close button.
 */
export function FaceLiveness({ onCapture, onClose }: { onCapture: (r: LivenessResult) => void; onClose?: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [phase, setPhase] = useState<Phase>('loading')
  const [hint, setHint] = useState('Loading face model…')
  const [error, setError] = useState<string | null>(null)

  // Keep mutable refs so the rAF loop sees latest without re-binding.
  const humanRef = useRef<unknown>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const stableRef = useRef(0)
  const runningRef = useRef(false)

  useEffect(() => {
    // The camera is an external system — auto-start on mount (like the QR scanner).
    start()
    return () => stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function stop() {
    runningRef.current = false
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  async function start() {
    setError(null)
    setPhase('loading')
    setHint('Loading face model…')
    try {
      const { Human } = await import('@vladmandic/human')
      const modelBasePath =
        process.env.NEXT_PUBLIC_HUMAN_MODELS || 'https://vladmandic.github.io/human-models/models/'
      const human = new Human({
        modelBasePath,
        cacheSensitivity: 0,
        face: {
          enabled: true,
          detector: { rotation: false, maxDetected: 1 },
          mesh: { enabled: true },
          iris: { enabled: false },
          description: { enabled: false },
          emotion: { enabled: false },
          antispoof: { enabled: true },
          liveness: { enabled: true },
        },
        body: { enabled: false },
        hand: { enabled: false },
        object: { enabled: false },
        gesture: { enabled: false },
      })
      await human.load()
      await human.warmup()
      humanRef.current = human

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 480, height: 480 },
        audio: false,
      })
      streamRef.current = stream
      const video = videoRef.current!
      video.srcObject = stream
      await video.play()

      setPhase('scanning')
      setHint('Center your face in the circle')
      runningRef.current = true
      stableRef.current = 0
      loop()
    } catch (e) {
      setError(
        (e as Error).message?.includes('Permission')
          ? 'Camera permission denied. Allow camera access and try again.'
          : 'Could not start camera or load the model. Check your connection and camera.',
      )
      setPhase('error')
      stop()
    }
  }

  async function loop() {
    const human = humanRef.current as {
      detect: (v: HTMLVideoElement) => Promise<{ face: Array<{ live?: number; real?: number; faceScore?: number }> }>
    } | null
    const video = videoRef.current
    if (!runningRef.current || !human || !video) return

    try {
      const res = await human.detect(video)
      const face = res.face?.[0]
      if (!face) {
        stableRef.current = 0
        setHint('No face detected — center your face')
      } else {
        const live = face.live ?? 0
        const real = face.real ?? 0
        const score = Math.min(live, real)
        if (score >= LIVENESS_THRESHOLD) {
          stableRef.current += 1
          setHint(`Hold still… ${Math.min(stableRef.current, 10)}/10`)
          if (stableRef.current >= 10) {
            capture(score)
            return
          }
        } else {
          stableRef.current = Math.max(0, stableRef.current - 1)
          setHint('Look straight at the camera in good light')
        }
      }
    } catch {
      // transient frame error — keep going
    }
    requestAnimationFrame(loop)
  }

  function capture(score: number) {
    const video = videoRef.current!
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    const selfieDataUrl = canvas.toDataURL('image/jpeg', 0.8)
    setPhase('captured')
    setHint('Liveness confirmed')
    stop()
    onCapture({ selfieDataUrl, score })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Camera */}
      <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted playsInline />

      {phase === 'error' ? (
        <div className="absolute inset-0 grid place-items-center p-8">
          <div className="w-full max-w-xs space-y-3 text-center">
            <div className="flex items-start gap-2 text-sm text-amber-200 bg-amber-950/60 rounded-lg p-3 text-left">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
            <button className="btn btn-primary w-full" onClick={start}>Try again</button>
            {process.env.NODE_ENV !== 'production' && (
              <button
                className="btn btn-ghost w-full text-xs text-white/70"
                onClick={() => onCapture({ selfieDataUrl: '', score: 0.9 })}
              >
                Continue without camera (dev only)
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Dimmed surround + round viewfinder */}
          <div className="absolute inset-0 grid place-items-center">
            <div
              className="relative w-64 h-64 rounded-full ring-4 ring-primary-500/70"
              style={{ boxShadow: '0 0 0 100vmax rgba(0,0,0,0.55)' }}
            >
              {phase === 'loading' && (
                <div className="absolute inset-0 grid place-items-center text-white/70"><Loader2 className="w-8 h-8 animate-spin" /></div>
              )}
              {phase === 'captured' && (
                <div className="absolute inset-0 grid place-items-center"><CheckCircle2 className="w-14 h-14 text-green-400" /></div>
              )}
              {phase === 'scanning' && (
                <ScanFace className="absolute inset-0 m-auto w-16 h-16 text-white/15" />
              )}
            </div>
          </div>
          <div className="absolute bottom-0 inset-x-0 p-8 text-center text-white/80 text-sm">{hint}</div>
        </>
      )}

      {/* Top controls */}
      {onClose && (
        <div className="absolute top-0 inset-x-0 p-4">
          <button onClick={onClose} className="grid place-items-center w-10 h-10 rounded-full bg-black/40 text-white backdrop-blur" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  )
}
