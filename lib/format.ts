const PT_MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

export function formatDobPortuguese(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')} / ${PT_MONTHS[d.getMonth()]} / ${d.getFullYear()}`
}

export function formatShortDate(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function calcAge(dob: Date): number {
  const ms = Date.now() - dob.getTime()
  return Math.floor(ms / (365.25 * 24 * 60 * 60 * 1000))
}

export function riskLabel(level: string): { label: string; color: string; dot: string } {
  switch (level) {
    case 'AAS':   return { label: 'AAS',   color: 'text-red-700',    dot: 'bg-red-500' }
    case 'MÉDIU': return { label: 'MÉDIU', color: 'text-amber-700',  dot: 'bg-amber-500' }
    default:      return { label: 'BAIXU', color: 'text-green-700',  dot: 'bg-green-500' }
  }
}
