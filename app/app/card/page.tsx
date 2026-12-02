import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { getCards } from '@/lib/card/operations'
import { CardTabClient } from './CardTabClient'

export const dynamic = 'force-dynamic'

export default async function CardTab() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  const cards = await getCards(viewer.id)
  return <CardTabClient initialCards={cards} />
}
