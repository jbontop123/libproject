import { Bell, User } from 'lucide-react'
import { Link } from 'react-router-dom'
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
        <Link
          to="/notification"
          aria-label="Notifications"
          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <Bell size={20} aria-hidden="true" />
        </Link>
        <button
          type="button"
          aria-label="Profile"
          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <User size={20} aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
