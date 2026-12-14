import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { Logo } from './Logo'

/** Standardized sub-page header: centered MegaPay logo with a back chevron. No page title. */
export function BackHeader({ href = '/app/profile' }: { title?: string; href?: string }) {
  return (
    <div className="relative flex items-center justify-center h-9 mb-5">
      <Link href={href} className="absolute left-0 grid place-items-center w-9 h-9 -ml-1 rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Back">
        <ChevronLeft className="w-5 h-5" />
      </Link>
      <Logo className="h-6 w-auto" />
    </div>
  )
}
