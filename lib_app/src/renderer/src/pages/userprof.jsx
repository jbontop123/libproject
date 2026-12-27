import { Link } from 'react-router-dom'
import { Bell, User  } from 'lucide-react'

export default function userprof() {
  return (
    <>
              <header className="flex min-h-[72px] w-full flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-white px-6 py-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500">Account / Profile</p>
          <h1 className="text-xl font-bold"> User Profile </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/notification"
            aria-label="Notifications"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Bell size={20} aria-hidden="true" />
          </Link>
          <Link
            to="/userprof"
            aria-label="User"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <User size={20} aria-hidden="true" />
          </Link>
        </div>
      </header>

         <div className='flex flex-wrap items-center justify-between px-10 mt-8 '>

        <div className="grid grid-cols-2 space-y-2">
            <div className="inline-flex items-center rounded-lg px-2 py-2">

            </div>

        </div>

      </div>



    </>
  )
}
