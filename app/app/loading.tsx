import { Logo } from '@/components/app/Logo'

export default function Loading() {
  return (
    <div className="min-h-[75vh] grid place-items-center">
      <Logo className="h-12 w-auto animate-pulse" />
    </div>
  )
}
