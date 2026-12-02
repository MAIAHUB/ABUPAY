import QRCode from 'qrcode'

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateAccessCode(): string {
  let out = ''
  for (let i = 0; i < 10; i++) out += ALPHA[Math.floor(Math.random() * ALPHA.length)]
  return out
}

export function generatePin(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

// Format a 9-digit national ID number as NNN-NNN-NNN-N (check-digit style)
export function formatNationalId(raw: string): string {
  const digits = raw.replace(/\D/g, '').padStart(10, '0').slice(-10)
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 9)}-${digits.slice(9, 10)}`
}

export async function qrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    margin: 1,
    width: 512,
    errorCorrectionLevel: 'M',
    color: { dark: '#0B0B0B', light: '#FAF6EE' },
  })
}
