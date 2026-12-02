import { Logo } from '@/components/app/Logo'

export default function Loading() {
  return (
    <div className="min-h-screen grid place-items-center bg-brand-bg">
      <Logo className="h-12 w-auto animate-pulse" />
    </div>
  )
}
