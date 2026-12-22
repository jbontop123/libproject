import { Book, CircleCheck, TriangleAlert } from 'lucide-react'

import { useLibraryData, loanStatus } from '../data/libraryData'

function Box() {
  const { books, loans } = useLibraryData()
  const items = [
    {
      id: 1,
      label: 'Total Books',
      icon: Book,
      num: books.reduce((sum, book) => sum + book.total_copies, 0),
      text: `${books.length} titles in the catalog`
    },
    {
      id: 2,
      label: 'Active Loans',
      icon: CircleCheck,
      num: loans.filter((loan) => loan.return_date === null).length,
      text: 'Loans not yet returned'
    },
    {
      id: 3,
      label: 'Overdue Loans',
      icon: TriangleAlert,
      num: loans.filter((loan) => loanStatus(loan) === 'Overdue').length,
      text: 'Unreturned loans past their due date'
    }
  ]
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex flex-col gap-1 rounded-lg border border-gray-200 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-6">
            <h2 className="text-sm text-gray-600">{item.label}</h2>
            <item.icon size={30} />
          </div>

          <p className="text-2xl font-bold">{item.num}</p>
          <p className="text-sm text-gray-500">{item.text}</p>
        </div>
      ))}
    </div>
  )
}

export default Box
