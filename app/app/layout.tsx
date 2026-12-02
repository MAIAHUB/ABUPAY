import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { NotificationProvider } from '@/components/app/NotificationProvider'
import { ViewerProvider } from '@/components/app/ViewerProvider'
import { PinPromptProvider } from '@/components/app/PinPrompt'
import { BottomTabBar } from '@/components/app/BottomTabBar'

export const dynamic = 'force-dynamic'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  return (
    <ViewerProvider
      value={{
        name: viewer.name,
        phoneE164: viewer.phoneE164,
        pinlessEnabled: viewer.pinlessEnabled,
        pinlessThreshold: viewer.pinlessThreshold,
      }}
    >
      <NotificationProvider>
        <PinPromptProvider>
          <div className="min-h-screen bg-brand-bg pb-24">{children}</div>
          <BottomTabBar />
        </PinPromptProvider>
      </NotificationProvider>
    </ViewerProvider>
  )
}
