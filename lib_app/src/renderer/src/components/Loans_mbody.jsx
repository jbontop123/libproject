import { useLibraryData, loanStatus } from '../data/libraryData'
const columns =
  'grid grid-cols-[0.6fr_2fr_1.5fr_1fr_1fr_1fr_0.6fr_0.8fr_0.8fr] items-center gap-4 px-4'

const Loans_mbody = () => {
  const { books, members, loans, loanitems, fine_payments } = useLibraryData()
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      {/* One row per loan; each loan can contain several loanitems. */}
      <header
        className={`${columns} border-b border-gray-200 bg-gray-50 py-3 text-xs font-semibold`}
      >
        <div>Loan ID</div>
        <div>Books / Quantity</div>
        <div>Borrowed By</div>
        <div>Loan Date</div>
        <div>Due Date</div>
        <div>Return Date</div>
        <div>Total Quantity</div>
        <div>Status</div>
        <div>Fines Paid ($)</div>
      </header>
      {loans.length === 0 && (
        <p className="p-4 text-sm text-gray-500">No loans in the database yet.</p>
      )}
      {loans.map((item) => {
        const member = members.find((row) => row.member_id === item.member_id)
        const details = loanitems.filter((row) => row.loan_id === item.loan_id)
        const status = loanStatus(item)
        const paid = fine_payments
          .filter((row) => row.loan_id === item.loan_id)
          .reduce((sum, row) => sum + Number(row.amount), 0)
        return (
          <div
            key={item.loan_id}
            className={`${columns} border-b border-gray-100 py-3 text-xs last:border-b-0`}
          >
            <div>{item.loan_id}</div>
            <div className="space-y-2">
              {details.map((detail) => {
                const book = books.find((row) => row.book_id === detail.book_id)
                return (
                  <div key={detail.item_id}>
                    <p className="font-semibold">{book?.book_title || `Book ${detail.book_id}`}</p>
                    <p className="text-gray-500">
                      Book ID {detail.book_id} · Qty {detail.quantity}
                    </p>
                  </div>
                )
              })}
            </div>
            <div className="min-w-0">
              <p className="font-medium">{member?.name || `Member ${item.member_id}`}</p>
              <p className="break-words text-gray-500">{member?.email}</p>
              <p className="text-gray-500">ID {item.member_id}</p>
            </div>
            <div>{item.loan_date}</div>
            <div>{item.due_date}</div>
            <div>{item.return_date || 'Not returned'}</div>
            <div>{item.total_quantity}</div>
            <div>
              <span
                className={`inline-block rounded-full px-2 py-1 text-[10px] font-medium ${status === 'Returned' ? 'bg-emerald-50 text-emerald-700' : status === 'Overdue' ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`}
              >
                {status}
              </span>
            </div>
            <div>{paid.toFixed(2)}</div>
          </div>
        )
      })}
    </div>
  )
}
export default Loans_mbody
