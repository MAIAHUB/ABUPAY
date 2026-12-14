import { Logo } from '@/components/app/Logo'

export default function Loading() {
  return (
    <div className="min-h-screen grid place-items-center bg-brand-bg">
      <Logo markOnly className="h-12 w-auto motion-safe:animate-pulse" />
    </div>
  )
}
