import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-brand-bg grid place-items-center px-4">
      <div className="card max-w-sm text-center">
        <div className="text-5xl font-semibold text-primary-500">404</div>
        <div className="mt-2 font-semibold text-gray-900">Page not found</div>
        <p className="mt-1 text-sm text-gray-500">
          We could not find that page. Check the link and try again.
        </p>
        <Link href="/" className="btn btn-primary mt-4">Go home</Link>
      </div>
    </main>
  )
}
