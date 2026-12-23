import { Link } from 'react-router-dom'
import { Search, Bell, User } from 'lucide-react'
const title = [{ id: 1, title1: 'Circulation', title2: 'Active Loans' }]

export default function LoansTabBar() {
  return (
    <header className="flex min-h-[72px] w-full flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-white px-6 py-3">
      <div className="flex flex-col gap-1">
        {title.map((item) => (
          <p key={item.id} className="text-xs text-gray-500">
            {item.title1} / {item.title2}
          </p>
        ))}
        <h1 className="text-xl font-bold">Loans &amp; Circulation</h1>
      </div>

      <div className="flex w-full items-center gap-3 md:w-auto">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 md:w-72">
          <Search size={16} className="shrink-0 text-gray-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search books and members"
            placeholder="Search books, members, loans..."
            className="min-w-0 w-full text-sm outline-none placeholder:text-gray-400"
          />
        </div>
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
