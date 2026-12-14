import { prisma } from '../db'
import { normalizePhone } from '../auth/otp'
import { transferP2P, OperationError } from './operations'
import { notify } from '../notify'
import { formatMYR } from '../money'

/** Create a money request from another MegaPay user (the payer). Notifies the payer. */
export async function createRequest(requesterId: string, payerPhone: string, sen: bigint, note?: string) {
  if (sen <= 0n) throw new OperationError('Enter an amount greater than zero.')
  const payer = await prisma.user.findUnique({ where: { phoneE164: normalizePhone(payerPhone) } })
  if (!payer) throw new OperationError('No MegaPay user with that number.')
  if (payer.id === requesterId) throw new OperationError('You cannot request from yourself.')

  const requester = await prisma.user.findUnique({ where: { id: requesterId } })
  const req = await prisma.moneyRequest.create({ data: { requesterId, payerId: payer.id, amount: sen, note } })
  await notify({
    userId: payer.id,
    type: 'TXN_OUT',
    title: 'Money requested',
    body: `${requester?.name ?? requester?.phoneE164 ?? 'Someone'} requests ${formatMYR(sen)}`,
    data: { requestId: req.id },
  })
  return req
}

export async function getRequests(userId: string) {
  const [incoming, outgoing] = await Promise.all([
    prisma.moneyRequest.findMany({ where: { payerId: userId }, orderBy: { createdAt: 'desc' }, take: 30, include: { requester: true } }),
    prisma.moneyRequest.findMany({ where: { requesterId: userId }, orderBy: { createdAt: 'desc' }, take: 30, include: { payer: true } }),
  ])
  return {
    incoming: incoming.map((r) => ({ id: r.id, from: r.requester.name ?? r.requester.phoneE164, amount: r.amount.toString(), note: r.note, status: r.status, createdAt: r.createdAt.toISOString() })),
    outgoing: outgoing.map((r) => ({ id: r.id, to: r.payer.name ?? r.payer.phoneE164, amount: r.amount.toString(), note: r.note, status: r.status, createdAt: r.createdAt.toISOString() })),
  }
}

/** Load a pending request the user must pay (for amount lookup + authorization). */
export async function getPayableRequest(payerId: string, requestId: string) {
  const req = await prisma.moneyRequest.findUnique({ where: { id: requestId }, include: { requester: true } })
  if (!req || req.payerId !== payerId) throw new OperationError('Request not found.')
  if (req.status !== 'PENDING') throw new OperationError('This request is no longer pending.')
  return req
}

/** Pay a pending request (PIN authorized by the route). Transfers payer → requester. */
export async function payRequest(payerId: string, requestId: string) {
  const req = await getPayableRequest(payerId, requestId)
  const txn = await transferP2P(payerId, req.requester.phoneE164, req.amount, `req:${req.id}`, req.note ?? 'Money request')
  await prisma.moneyRequest.update({ where: { id: req.id }, data: { status: 'PAID', transactionId: txn.id } })
  return txn
}

export async function declineRequest(payerId: string, requestId: string) {
  const req = await prisma.moneyRequest.findUnique({ where: { id: requestId } })
  if (!req || req.payerId !== payerId) throw new OperationError('Request not found.')
  if (req.status === 'PENDING') await prisma.moneyRequest.update({ where: { id: req.id }, data: { status: 'DECLINED' } })
  return { ok: true }
}
