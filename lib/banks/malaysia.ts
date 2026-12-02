/** Malaysian banks for cash-out / DuitNow transfers. code = stable key, name = display. */
export const MY_BANKS: { code: string; name: string }[] = [
  { code: 'MBB', name: 'Maybank' },
  { code: 'CIMB', name: 'CIMB Bank' },
  { code: 'PBB', name: 'Public Bank' },
  { code: 'RHB', name: 'RHB Bank' },
  { code: 'HLB', name: 'Hong Leong Bank' },
  { code: 'AMB', name: 'AmBank' },
  { code: 'BIMB', name: 'Bank Islam' },
  { code: 'BSN', name: 'Bank Simpanan Nasional' },
  { code: 'OCBC', name: 'OCBC Bank' },
  { code: 'HSBC', name: 'HSBC Bank' },
  { code: 'UOB', name: 'UOB Bank' },
  { code: 'AFFIN', name: 'Affin Bank' },
  { code: 'ALLIANCE', name: 'Alliance Bank' },
  { code: 'MBSB', name: 'MBSB Bank' },
  { code: 'AGRO', name: 'Agrobank' },
  { code: 'BMMB', name: 'Bank Muamalat' },
  { code: 'RAKYAT', name: 'Bank Rakyat' },
  { code: 'SCB', name: 'Standard Chartered' },
  { code: 'CITI', name: 'Citibank' },
]

export function bankName(code: string): string {
  return MY_BANKS.find((b) => b.code === code)?.name ?? code
}
