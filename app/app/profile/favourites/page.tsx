import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { getFavourites } from '@/lib/duitnow/favourites'
import { FavouritesClient } from './FavouritesClient'

export const dynamic = 'force-dynamic'

export default async function Favourites() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  const favourites = await getFavourites(viewer.id)
  return <FavouritesClient initialFavourites={favourites} />
}
