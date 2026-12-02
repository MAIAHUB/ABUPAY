import { prisma } from '@/lib/db'

export interface FavouriteDTO {
  id: string
  nickname: string
  proxyType: string
  proxyValue: string
  bankCode: string | null
}

/** List a user's DuitNow favourites, newest first. */
export async function getFavourites(userId: string): Promise<FavouriteDTO[]> {
  const favs = await prisma.duitNowFavourite.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } })
  return favs.map((f) => ({ id: f.id, nickname: f.nickname, proxyType: f.proxyType, proxyValue: f.proxyValue, bankCode: f.bankCode }))
}
