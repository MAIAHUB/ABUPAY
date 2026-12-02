import { AppTopBar } from './AppTopBar'

export function ComingSoon({ title, note }: { title: string; note: string }) {
  return (
    <div className="max-w-md mx-auto px-5 py-6 space-y-5">
      <AppTopBar />
      <div className="card text-center py-12">
        <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
        <p className="text-sm text-gray-500 mt-2">{note}</p>
      </div>
    </div>
  )
}
