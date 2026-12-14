import { CardFormFactor, CardStatus } from '@prisma/client'
import { prisma } from '../db'
import { cardProcessor } from './provider'
import { notify } from '../notify'

export class CardError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CardError'
  }
}

async function cardholderName(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { kycProfile: true } })
  const name = user?.kycProfile?.fullName || user?.name || 'MEGAPAY MEMBER'
  return name.toUpperCase().slice(0, 26)
}

/** Issue a virtual card (active immediately). One virtual card per user for now. */
export async function issueVirtualCard(userId: string) {
  const existingVirtual = await prisma.card.findFirst({ where: { userId, formFactor: CardFormFactor.VIRTUAL, status: { not: CardStatus.CANCELLED } } })
  if (existingVirtual) throw new CardError('You already have a virtual card.')

  const issued = await cardProcessor.issue({ cardholderName: await cardholderName(userId), currentYear: new Date().getFullYear() })
  const card = await prisma.card.create({
    data: {
      userId,
      formFactor: CardFormFactor.VIRTUAL,
      status: CardStatus.ACTIVE,
      processorCardToken: issued.processorCardToken,
      network: issued.network,
      bin: issued.bin,
      panLast4: issued.panLast4,
      expiryMonth: issued.expiryMonth,
      expiryYear: issued.expiryYear,
      cardholderName: await cardholderName(userId),
    },
  })
  await notify({ userId, type: 'SECURITY', title: 'Virtual card ready', body: `Your MegaPay VISA ending ${card.panLast4} is active.` })
  return card
}

export interface ShippingAddress {
  recipient: string
  line: string
  city: string
  state: string
  postcode: string
  phone: string
}

/** Apply for a physical card — created in REQUESTED state (shipped, then activated on receipt). */
export async function applyPhysicalCard(userId: string, address: ShippingAddress) {
  const existing = await prisma.card.findFirst({ where: { userId, formFactor: CardFormFactor.PHYSICAL, status: { notIn: [CardStatus.CANCELLED, CardStatus.EXPIRED] } } })
  if (existing) throw new CardError('You already have a physical card on the way or active.')

  const issued = await cardProcessor.issue({ cardholderName: await cardholderName(userId), currentYear: new Date().getFullYear() })
  const card = await prisma.card.create({
    data: {
      userId,
      formFactor: CardFormFactor.PHYSICAL,
      status: CardStatus.REQUESTED,
      processorCardToken: issued.processorCardToken,
      network: issued.network,
      bin: issued.bin,
      panLast4: issued.panLast4,
      expiryMonth: issued.expiryMonth,
      expiryYear: issued.expiryYear,
      cardholderName: await cardholderName(userId),
      shippingAddress: { ...address },
    },
  })
  await notify({ userId, type: 'SECURITY', title: 'Physical card requested', body: `Your MegaPay card ending ${card.panLast4} is on its way.` })
  return card
}

async function ownedCard(userId: string, cardId: string) {
  const card = await prisma.card.findUnique({ where: { id: cardId } })
  if (!card || card.userId !== userId) throw new CardError('Card not found.')
  return card
}

/** Freeze / unfreeze a card. */
export async function setFrozen(userId: string, cardId: string, frozen: boolean) {
  const card = await ownedCard(userId, cardId)
  const locked: CardStatus[] = [CardStatus.BLOCKED, CardStatus.CANCELLED, CardStatus.EXPIRED]
  if (locked.includes(card.status)) {
    throw new CardError('This card cannot be changed.')
  }
  return prisma.card.update({ where: { id: cardId }, data: { status: frozen ? CardStatus.FROZEN : CardStatus.ACTIVE } })
}

export interface CardPreferences {
  onlineEnabled?: boolean
  contactlessEnabled?: boolean
  overseasEnabled?: boolean
  ecommerceEnabled?: boolean
  perTxnLimit?: bigint | null
  dailyLimit?: bigint | null
}

export async function updatePreferences(userId: string, cardId: string, prefs: CardPreferences) {
  await ownedCard(userId, cardId)
  return prisma.card.update({ where: { id: cardId }, data: prefs })
}

/** Reveal full PAN/CVV from the processor vault. Caller MUST have verified the PIN. Nothing persisted. */
export async function revealCard(userId: string, cardId: string) {
  const card = await ownedCard(userId, cardId)
  return cardProcessor.reveal(card.processorCardToken, {
    bin: card.bin,
    panLast4: card.panLast4,
    expiryMonth: card.expiryMonth,
    expiryYear: card.expiryYear,
  })
}

export interface CardDTO {
  id: string
  formFactor: CardFormFactor
  status: CardStatus
  network: string
  panLast4: string
  maskedPan: string
  expiry: string // MM/YY
  cardholderName: string
  onlineEnabled: boolean
  contactlessEnabled: boolean
  overseasEnabled: boolean
  ecommerceEnabled: boolean
  perTxnLimit: string | null
  dailyLimit: string | null
}

/** List the user's cards as safe DTOs (no secrets). */
export async function getCards(userId: string): Promise<CardDTO[]> {
  const cards = await prisma.card.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } })
  // Resolve the holder name live from the IC (KYC) full name, so cards issued before
  // eKYC completion still show the verified name instead of the "MEGAPAY MEMBER" fallback.
  const holder = await cardholderName(userId)
  return cards.map((c) => ({
    id: c.id,
    formFactor: c.formFactor,
    status: c.status,
    network: c.network,
    panLast4: c.panLast4,
    maskedPan: `•••• •••• •••• ${c.panLast4}`,
    expiry: `${String(c.expiryMonth).padStart(2, '0')}/${String(c.expiryYear).slice(-2)}`,
    cardholderName: holder,
    onlineEnabled: c.onlineEnabled,
    contactlessEnabled: c.contactlessEnabled,
    overseasEnabled: c.overseasEnabled,
    ecommerceEnabled: c.ecommerceEnabled,
    perTxnLimit: c.perTxnLimit?.toString() ?? null,
    dailyLimit: c.dailyLimit?.toString() ?? null,
  }))
}
