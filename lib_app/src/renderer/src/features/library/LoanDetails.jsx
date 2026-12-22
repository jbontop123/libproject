import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { localDateKey, loanStatus, mutateLibrary, useLibraryData } from '../../data/libraryData'
import { defaults, loadSettings } from '../../settings/librarySettings.mjs'

const inputClass =
  'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-blue-600'
function LoanDetails() {
  const { id } = useParams()
  const data = useLibraryData()
  const location = useLocation()
  const loan = data.loans.find((row) => row.loan_id === Number(id))
  const [message, setMessage] = useState(location.state?.message || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmReturn, setConfirmReturn] = useState(false)
  const [returnDate, setReturnDate] = useState(localDateKey())
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(localDateKey())
  const [rules] = useState(() => {
    try {
      return loadSettings(window.localStorage)
    } catch {
      return defaults
    }
  })
  async function save(operation, input) {
    if (busy) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const result = await mutateLibrary(operation, input)
      setMessage(
        `${operation === 'returnLoan' ? 'Loan returned. Copies are available again.' : 'Payment recorded.'}${result.refreshed ? '' : ' Refresh to load changes.'}`
      )
      setConfirmReturn(false)
      setAmount('')
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }
  if (!loan)
    return (
      <div role="main" className="p-6">
        <p>Loan not found. Refresh the records if it was just created.</p>
        <Link to="/loans" className="text-blue-600 underline">
          Back to loans
        </Link>
      </div>
    )
  const member = data.members.find((row) => row.member_id === loan.member_id)
  const items = data.loanitems.filter((row) => row.loan_id === loan.loan_id)
  const payments = data.fine_payments.filter((row) => row.loan_id === loan.loan_id)
  const paid = payments.reduce((sum, payment) => sum + Number(payment.amount), 0)
  const lateDays = Math.max(
    0,
    Math.round(
      (Date.parse((loan.return_date || localDateKey()) + 'T12:00:00Z') -
        Date.parse(loan.due_date + 'T12:00:00Z')) /
        86400000
    ) - rules.gracePeriod
  )
  const estimate = lateDays * rules.dailyFine
  return (
    <div role="main" className="space-y-4 p-4 lg:p-6">
      <Link to="/loans" className="text-sm text-blue-600 hover:underline">
        Back to loans
      </Link>
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold">Loan #{loan.loan_id}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {member?.name} - {member?.email}
        </p>
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
          <div>
            <p className="text-gray-500">Loan Date</p>
            {loan.loan_date}
          </div>
          <div>
            <p className="text-gray-500">Due Date</p>
            {loan.due_date}
          </div>
          <div>
            <p className="text-gray-500">Return Date</p>
            {loan.return_date || 'Not returned'}
          </div>
          <div>
            <p className="text-gray-500">Status</p>
            {loanStatus(loan)}
          </div>
        </div>
        <div className="mt-4 divide-y rounded-lg border border-gray-200">
          {items.map((item) => {
            const book = data.books.find((row) => row.book_id === item.book_id)
            return (
              <div key={item.item_id} className="flex justify-between gap-4 p-3 text-sm">
                <div>
                  <p className="font-medium">{book?.book_title || `Book ${item.book_id}`}</p>
                  <p className="text-gray-500">{book?.author}</p>
                </div>
                <p>Quantity: {item.quantity}</p>
              </div>
            )
          })}
        </div>
        <p className="mt-3 text-sm font-medium">Total quantity: {loan.total_quantity}</p>
      </div>
      {message && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {!loan.return_date && (
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="font-semibold">Return Loan</h2>
          <p className="mt-1 text-sm text-gray-500">
            This returns all {loan.total_quantity} copies together. Your database records one return
            date per loan.
          </p>
          <label className="mt-3 flex max-w-xs flex-col gap-2 text-sm">
            Return Date
            <input
              name="return_date"
              type="date"
              min={loan.loan_date}
              max={localDateKey()}
              value={returnDate}
              onChange={(event) => {
                setReturnDate(event.target.value)
                setConfirmReturn(false)
              }}
              className={inputClass}
              disabled={busy}
            />
          </label>
          {confirmReturn ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p className="text-sm">Confirm all books were returned on {returnDate}?</p>
              <button
                type="button"
                disabled={busy || data.loading}
                onClick={() =>
                  save('returnLoan', { loan_id: loan.loan_id, return_date: returnDate })
                }
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Confirm Return'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmReturn(false)}
                className="text-sm underline"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy || data.loading}
              onClick={() => setConfirmReturn(true)}
              className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              Return Loan
            </button>
          )}
        </div>
      )}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-semibold">Fine Payments</h2>
        <p className="mt-2 text-sm">
          Recorded payments: <strong>${paid.toFixed(2)}</strong>
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Estimate using current settings: ${estimate.toFixed(2)} ({lateDays} chargeable days at $
          {Number(rules.dailyFine).toFixed(2)}/day per loan, after {rules.gracePeriod} grace days).
          Confirm the amount with the patron before recording payment.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void save('recordPayment', {
              loan_id: loan.loan_id,
              amount: Number(amount),
              payment_date: paymentDate
            })
          }}
          className="mt-4 flex flex-wrap items-end gap-3"
        >
          <label className="flex flex-col gap-2 text-sm">
            Amount received ($)
            <input
              name="amount"
              type="number"
              required
              min="0.01"
              max="99999999.99"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              disabled={busy}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-2 text-sm">
            Payment Date
            <input
              name="payment_date"
              type="date"
              required
              min={loan.loan_date}
              max={localDateKey()}
              value={paymentDate}
              onChange={(event) => setPaymentDate(event.target.value)}
              disabled={busy}
              className={inputClass}
            />
          </label>
          <button
            type="submit"
            disabled={busy || data.loading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {busy ? 'Saving...' : 'Record Payment'}
          </button>
        </form>
        <p className="mt-2 text-xs text-gray-500">
          Records an already received payment; does not charge a card or transfer money.
        </p>
        <div className="mt-4 space-y-2">
          {payments.length ? (
            payments.map((payment) => (
              <div key={payment.payment_id} className="flex justify-between border-t py-2 text-sm">
                <span>
                  #{payment.payment_id} - {payment.payment_date}
                </span>
                <span>${Number(payment.amount).toFixed(2)}</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500">No payments recorded.</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default function LoanDetailsRoute() {
  const { id } = useParams()
  return <LoanDetails key={id} />
}
