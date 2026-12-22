import { LogOut } from 'lucide-react'
import { Link } from 'react-router-dom'

const Signoutb = () => {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
          <LogOut size={20} aria-hidden="true" />
        </div>

        <h2 className="text-center text-lg font-bold text-slate-900">Sign Out of BookShelf?</h2>
        <p className="mt-2 text-center text-sm text-slate-500">
          Are you sure you want to log out of your account? You will need to sign back in with your
          credentials to access the library dashboard.
        </p>

        <div className="mt-5 space-y-3">
          <button className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700">
            Sign Out
          </button>
          <Link
            to="/"
            className="block w-full rounded-lg border border-gray-200 py-2.5 text-center text-sm font-medium text-slate-600 hover:bg-gray-50"
          >
            Cancel &amp; Return
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Signoutb
