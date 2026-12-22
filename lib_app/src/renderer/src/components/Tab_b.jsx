import { Bell, User } from 'lucide-react'

export default function TabBar() {
  const date = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  return (
    <header className="flex min-h-[72px] w-full flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-white px-6 py-3">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">Dashboard</h1>
        <p className="text-xs text-gray-500">{date}</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Notifications"
          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
        >
          <Bell size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Profile"
          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
        >
          <User size={20} aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
