import { Home, Book, User2, Settings, Calendar, LogOut, CircleHelp } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const items = [
  { id: 1, icon: Home, text: 'Dashboard', to: '/' },
  { id: 2, icon: Book, text: 'Books', to: '/books' },
  { id: 3, icon: User2, text: 'Members', to: '/members' },
  { id: 4, icon: Calendar, text: 'Loans', to: '/loans' },
  { id: 5, icon: Settings, text: 'Settings', to: '/settings' }
]

export default function Sidebar() {
  return (
    <aside className="flex flex-1 flex-col border-b border-gray-200 bg-white p-4 text-gray-700 md:w-48 md:border-b-0 md:border-r">
      <nav aria-label="Main navigation" className="mt-4 flex flex-col gap-6">
        {items.map((item) =>
          item.to ? (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-2 py-2 ${isActive ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'}`
              }
            >
              <item.icon size={20} aria-hidden="true" />
              <span>{item.text}</span>
            </NavLink>
          ) : (
            <button
              key={item.id}
              type="button"
              disabled
              title="Members page coming soon"
              className="flex items-center gap-3 rounded-lg px-2 py-2 text-gray-400"
            >
              <item.icon size={20} aria-hidden="true" />
              <span>{item.text}</span>
            </button>
          )
        )}
      </nav>

      {/* Auto margin uses the remaining sidebar space above these actions. */}
      <div className="mt-auto pt-6">
        <div className="flex flex-col gap-2 border-t border-gray-200 pt-4">
          <NavLink
            to="/signout"
            className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-xs font-semibold hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <LogOut size={15} className="shrink-0" aria-hidden="true" />
            Sign Out
          </NavLink>
          <NavLink
            to="/help"
            className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-xs font-semibold hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <CircleHelp size={15} className="shrink-0" aria-hidden="true" />
            Help &amp; Support
          </NavLink>
        </div>
      </div>
    </aside>
  )
}
