import { Prisma } from '@prisma/client'
import { prisma } from './db'

export type NotificationType = 'TXN_IN' | 'TXN_OUT' | 'SECURITY' | 'KYC' | 'PROMO' | 'SALARY' | 'REMITTANCE'

/** Create an in-app notification. `moneyIn` drives the client "kaching" sound. */
export async function notify(params: {
  userId: string
  type: NotificationType
  title: string
  body: string
  moneyIn?: boolean
  data?: Prisma.InputJsonValue
  tx?: Prisma.TransactionClient
}) {
  const db = params.tx ?? prisma
  return db.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      body: params.body,
      moneyIn: params.moneyIn ?? false,
      data: params.data,
    },
  })
}

export interface NotificationDTO {
  id: string
  type: string
  title: string
  body: string
  moneyIn: boolean
  read: boolean
  createdAt: string
}

/** The latest notifications for a user plus their unread count. */
export async function listNotifications(userId: string): Promise<{ unread: number; notifications: NotificationDTO[] }> {
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 30 }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ])

  return {
    unread,
    notifications: items.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      moneyIn: n.moneyIn,
      read: !!n.readAt,
      createdAt: n.createdAt.toISOString(),
    })),
  }
}
