import { Link } from 'react-router-dom'
import { ArrowLeftRight, BookOpen, HandCoins, Plus } from 'lucide-react'

import { useLibraryData, loanStatus } from '../data/libraryData'

const Mpsection = () => {
  const { loans, members } = useLibraryData()
  const activities = [...loans]
    .sort((a, b) => (b.return_date || b.loan_date).localeCompare(a.return_date || a.loan_date))
    .slice(0, 3)
    .map((loan) => {
      const status = loanStatus(loan)
      return {
        id: loan.loan_id,
        title: `Loan ${loan.loan_id} - ${members.find((member) => member.member_id === loan.member_id)?.name || 'Member'}`,
        detail: `${loan.return_date ? 'Returned' : 'Issued'} ${loan.return_date || loan.loan_date}`,
        status,
        cover: 'bg-slate-800 text-white',
        badge:
          status === 'Returned'
            ? 'bg-emerald-50 text-emerald-700'
            : status === 'Overdue'
              ? 'bg-red-50 text-red-700'
              : 'bg-blue-50 text-blue-700'
      }
    })
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold">Quick Actions</h2>
        <div className="flex flex-col gap-2">
          <Link
            to="/books/new"
            className="flex items-center justify-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Plus size={16} aria-hidden="true" />
            Add Book
          </Link>
          <Link
            to="/loans/new"
            className="flex items-center justify-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <HandCoins size={16} aria-hidden="true" />
            Issue Loan
          </Link>
          <Link
            to="/loans"
            className="flex items-center justify-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <ArrowLeftRight size={16} aria-hidden="true" />
            Process Return
          </Link>
        </div>
      </section>

      <section className="flex-1 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold">Recent Activity</h2>
        {activities.length === 0 && <p className="text-sm text-gray-500">No loan activity yet.</p>}
        <ul className="space-y-4">
          {activities.map((activity) => (
            <li key={activity.id} className="flex items-center gap-3">
              <div
                className={`flex h-11 w-8 shrink-0 items-center justify-center rounded-sm ${activity.cover}`}
                aria-hidden="true"
              >
                <BookOpen size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium">{activity.title}</p>
                <p className="mt-1 text-xs text-gray-500">{activity.detail}</p>
              </div>
              <span
                className={`shrink-0 rounded px-1.5 py-1 text-[10px] font-medium ${activity.badge}`}
              >
                {activity.status}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

export default Mpsection
