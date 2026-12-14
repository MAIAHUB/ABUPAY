'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { X, QrCode, ScanLine, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Modal } from '@/components/app/Modal'
import { Logo } from '@/components/app/Logo'
import { ReceiptScreen } from '@/components/app/ReceiptScreen'
import { usePinPrompt } from '@/components/app/PinPrompt'
import { useViewer, usePinlessThreshold } from '@/components/app/ViewerProvider'

type Tab = 'scan' | 'mine'
type PayTarget = { kind: 'person'; phone: string; label: string } | { kind: 'merchant'; name: string }

const PREFIX = 'ABUPAY:' // MegaPay person-QR payload, e.g. ABUPAY:+60123456789

export default function ScanPay() {
  const viewer = useViewer()
  const [tab, setTab] = useState<Tab>('scan')
  const [myQr, setMyQr] = useState<string | null>(null)
  const [camError, setCamError] = useState<string | null>(null)
  const [target, setTarget] = useState<PayTarget | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const scannerRef = useRef<{ stop: () => void; destroy: () => void } | null>(null)

  // My QR (encodes the user's phone) — generated from the shared viewer context (no fetch).
  useEffect(() => {
    if (!viewer?.phoneE164) return
    let active = true
    ;(async () => {
      const QRCode = (await import('qrcode')).default
      const url = await QRCode.toDataURL(`${PREFIX}${viewer.phoneE164}`, { margin: 1, width: 600, color: { dark: '#0E1B30', light: '#FFFFFF' } })
      if (active) setMyQr(url)
    })()
    return () => { active = false }
  }, [viewer?.phoneE164])

  const stopScanner = useCallback(() => {
    scannerRef.current?.stop()
    scannerRef.current?.destroy()
    scannerRef.current = null
  }, [])

  const onDecode = useCallback((text: string) => {
    stopScanner()
    if (text.startsWith(PREFIX)) {
      const phone = text.slice(PREFIX.length).trim()
      setTarget({ kind: 'person', phone, label: phone })
    } else {
      setTarget({ kind: 'merchant', name: text.slice(0, 60) })
    }
  }, [stopScanner])

  const startScanner = useCallback(async () => {
    if (scannerRef.current) return
    setCamError(null)
    try {
      const QrScanner = (await import('qr-scanner')).default
      const video = videoRef.current
      if (!video) return
      const scanner = new QrScanner(video, (res: { data: string }) => onDecode(res.data), {
        highlightScanRegion: false,
        highlightCodeOutline: true,
        returnDetailedScanResult: true,
      })
      scannerRef.current = scanner
      await scanner.start()
    } catch {
      setCamError('Allow camera access to scan, or use "My QR" so others can pay you.')
    }
  }, [onDecode])

  // Auto-start the camera on the Scan tab; stop when leaving / on the My QR tab.
  // (startScanner syncs with the camera — a legitimate external-system effect.)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (tab === 'scan' && !target) startScanner()
    else stopScanner()
    return () => stopScanner()
  }, [tab, target, startScanner, stopScanner])

  return (
    <div className="fixed inset-0 z-40 bg-black">
      {/* Camera */}
      <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted playsInline />

      {tab === 'scan' ? (
        <>
          {/* Dimmed surround + scan window */}
          {!camError && (
            <div className="absolute inset-0 grid place-items-center">
              <div className="relative w-64 h-64 rounded-3xl ring-2 ring-white/80" style={{ boxShadow: '0 0 0 100vmax rgba(0,0,0,0.55)' }}>
                <ScanLine className="absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto w-56 h-10 text-white/40" />
              </div>
            </div>
          )}
          {camError && (
            <div className="absolute inset-0 grid place-items-center p-8">
              <p className="text-center text-white/90 text-sm max-w-xs">{camError}</p>
            </div>
          )}
          <div className="absolute bottom-0 inset-x-0 p-8 text-center text-white/80 text-sm">
            Scan an MegaPay or DuitNow QR to pay
          </div>
        </>
      ) : (
        // My QR panel
        <div className="absolute inset-0 bg-brand-bg grid place-items-center p-8">
          <div className="text-center space-y-4">
            <div className="flex justify-center"><Logo className="h-9 w-auto" /></div>
            <p className="text-sm text-gray-500">Show this so others can pay you with DuitNow.</p>
            <div className="mx-auto inline-block p-3 rounded-2xl border-2 border-gray-200 bg-[#ffffff]">
              {myQr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={myQr} alt="My MegaPay QR" className="w-60 h-60" />
              ) : (
                <div className="w-60 h-60 grid place-items-center text-gray-400"><Loader2 className="w-6 h-6 animate-spin" /></div>
              )}
            </div>
            <div>
              {viewer?.name && <div className="font-semibold text-gray-900">{viewer.name}</div>}
              <div className={viewer?.name ? 'text-sm text-gray-500' : 'font-medium text-gray-900'}>{viewer?.phoneE164}</div>
            </div>
          </div>
        </div>
      )}

      {/* Top controls */}
      <div className="absolute top-0 inset-x-0 p-4 flex items-center justify-between">
        <Link href="/app" className="grid place-items-center w-10 h-10 rounded-full bg-black/40 text-white backdrop-blur" aria-label="Close">
          <X className="w-5 h-5" />
        </Link>
        <button
          onClick={() => setTab((t) => (t === 'scan' ? 'mine' : 'scan'))}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-black/40 text-white text-sm backdrop-blur"
        >
          {tab === 'scan' ? <><QrCode className="w-4 h-4" /> My QR</> : <><ScanLine className="w-4 h-4" /> Scan</>}
        </button>
      </div>

      {target && <PaySheet target={target} onClose={() => setTarget(null)} />}
    </div>
  )
}

function PaySheet({ target, onClose }: { target: PayTarget; onClose: () => void }) {
  const threshold = usePinlessThreshold()
  const { requestPin, isPinOpen } = usePinPrompt()
  const [step, setStep] = useState<'enter' | 'confirm' | 'done'>('enter')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [ref, setRef] = useState('')
  const [toName, setToName] = useState('')

  const amountSen = (() => { try { return amount ? BigInt(Math.round(parseFloat(amount) * 100)) : 0n } catch { return 0n } })()
  const needPin = threshold === null || amountSen <= 0n || amountSen > threshold
  const label = target.kind === 'person' ? target.label : target.name

  async function submitPay(pin?: string): Promise<{ ref?: string; to?: string }> {
    const url = target.kind === 'person' ? '/api/wallet/transfer' : '/api/wallet/qr-pay'
    const body = target.kind === 'person'
      ? { toPhone: target.phone, amount, ...(pin ? { pin } : {}), idempotencyKey: crypto.randomUUID() }
      : { merchant: target.name, amount, ...(pin ? { pin } : {}), idempotencyKey: crypto.randomUUID() }
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Payment failed')
    return data
  }

  async function pay() {
    try {
      let data: { ref?: string; to?: string } | null
      if (needPin) {
        data = await requestPin({ title: 'Confirm payment', subtitle: `Pay RM ${amount} to ${label}`, submit: (pin) => submitPay(pin) })
        if (!data) return
      } else {
        setBusy(true)
        data = await submitPay()
      }
      setRef(data.ref ?? '')
      setToName(data.to ?? label)
      setStep('done')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // Full-page receipt; Done/X return to the homepage.
  if (step === 'done') {
    return <ReceiptScreen amountSen={amountSen.toString()} to={toName} reference={ref} onDone={onClose} />
  }

  const title = target.kind === 'person' ? `Pay ${target.label}` : `Pay ${target.name}`

  return (
    <Modal title={title} open={!isPinOpen} onClose={onClose}>
      {step === 'enter' && (
        <div className="space-y-3">
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">RM</span>
            <input className="input pl-12 text-lg font-semibold tabular-nums" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} autoFocus />
          </div>
          <button className="btn btn-primary btn-lg w-full" disabled={amountSen <= 0n} onClick={() => setStep('confirm')}>Review</button>
        </div>
      )}

      {step === 'confirm' && (
        <div className="space-y-3">
          <div className="rounded-xl bg-primary-50 p-4 text-center">
            <div className="text-xs text-primary-700/70 uppercase tracking-wide">Paying {label}</div>
            <div className="text-2xl font-semibold text-primary-900 tabular-nums">RM {amount}</div>
          </div>
          {!needPin && <p className="text-xs text-gray-400 text-center">PIN-less payment — under your set limit.</p>}
          <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={pay}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : `Pay RM ${amount}`}</button>
          <button className="btn btn-ghost w-full" disabled={busy} onClick={() => setStep('enter')}>Edit amount</button>
        </div>
      )}
    </Modal>
  )
}
