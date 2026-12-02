'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/db'
import { requireRole, AdminAuthError } from '@/lib/admin/auth'
import { creditSalaryBatch } from '@/lib/salary/operations'
import { toSen } from '@/lib/money'

export type SalaryResult =
  | { ok: true; reference: string; credited: number; unmatched: number; status: string }
  | { ok: false; error: string }

/**
 * Disburse a salary batch. Input lines are `phone,amount` (amount in RM). OPERATOR/SUPER_ADMIN.
 * Matched workers are credited (money-in + notification); unmatched phones are flagged.
 */
export async function runSalaryBatch(input: { employerName: string; lines: { phone: string; amount: string }[] }): Promise<SalaryResult> {
  try {
    const admin = await requireRole('SUPER_ADMIN', 'OPERATOR')
    const employerName = input.employerName.trim()
    if (employerName.length < 2) throw new Error('Enter an employer name')
    if (input.lines.length === 0) throw new Error('Add at least one worker line')

    const lines = input.lines.map((l, i) => {
      if (!l.phone.trim()) throw new Error(`Line ${i + 1}: missing phone`)
      let amountSen: bigint
      try {
        amountSen = toSen(l.amount)
      } catch {
        throw new Error(`Line ${i + 1}: invalid amount`)
      }
      if (amountSen <= 0n) throw new Error(`Line ${i + 1}: amount must be greater than zero`)
      return { phone: l.phone.trim(), amountSen }
    })

    const result = await creditSalaryBatch(employerName, lines)
    await prisma.auditLog.create({
      data: {
        actorType: 'ADMIN', actorId: admin.id, action: 'SALARY_BATCH', entityType: 'SalaryBatch', entityId: result.batchId,
        after: { reference: result.reference, credited: result.credited, unmatched: result.unmatched, status: result.status },
      },
    })
    revalidatePath('/admin/salary')
    return { ok: true, reference: result.reference, credited: result.credited, unmatched: result.unmatched, status: result.status }
  } catch (e) {
    if (e instanceof AdminAuthError) return { ok: false, error: e.message }
    return { ok: false, error: (e as Error).message || 'Salary disbursement failed' }
  }
}
