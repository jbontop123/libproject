import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  availableCopies,
  localDateKey,
  mutateLibrary,
  useLibraryData
} from '../../data/libraryData'
import { defaults, loadSettings } from '../../settings/librarySettings.mjs'

const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-blue-600'
export default function LoanForm() {
  const { books, members, loans } = useLibraryData()
  const navigate = useNavigate()
  const [rules] = useState(() => {
    try {
      return loadSettings(window.localStorage)
    } catch {
      return defaults
    }
  })
  const [memberId, setMemberId] = useState('')
  const [loanDate, setLoanDate] = useState(localDateKey())
  const [dueDate, setDueDate] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() + rules.loanDuration)
    return localDateKey(date)
  })
  const [items, setItems] = useState([{ key: 1, book_id: '', quantity: 1 }])
  const [nextKey, setNextKey] = useState(2)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const total = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
  const borrowed = loans
    .filter((loan) => loan.member_id === Number(memberId) && !loan.return_date)
    .reduce((sum, loan) => sum + loan.total_quantity, 0)
  const canIssue = members.length > 0 && books.some((book) => availableCopies(book) > 0)
  function update(key, field, value) {
    setItems(items.map((item) => (item.key === key ? { ...item, [field]: value } : item)))
  }
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const result = await mutateLibrary('issueLoan', {
        member_id: Number(memberId),
        loan_date: loanDate,
        due_date: dueDate,
        max_books: rules.maxBooks,
        items: items.map((item) => ({
          book_id: Number(item.book_id),
          quantity: Number(item.quantity)
        }))
      })
      navigate(`/loans/${result.loan_id}`, {
        replace: true,
        state: {
          message: `Loan issued.${result.refreshed ? '' : ' Refresh to load the saved record.'}`
        }
      })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div role="main" className="p-4 lg:p-6">
      <Link to="/loans" className="text-sm text-blue-600 hover:underline">
        Back to loans
      </Link>
      <form
        onSubmit={submit}
        className="mx-auto mt-4 max-w-3xl space-y-5 rounded-xl border border-gray-200 bg-white p-6"
      >
        <h1 className="text-xl font-bold">Issue Loan</h1>
        <p className="text-sm text-gray-500">
          Select a member and one or more books. Availability is checked again when saving.
        </p>
        {!canIssue && (
          <p role="alert" className="rounded bg-amber-50 p-3 text-sm">
            Add a{' '}
            <Link to="/members/new" className="underline">
              member
            </Link>{' '}
            and at least one{' '}
            <Link to="/books/new" className="underline">
              available book
            </Link>{' '}
            first.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <fieldset disabled={busy || !canIssue} className="space-y-4">
          <label className="flex flex-col gap-2 text-sm font-medium">
            Member *
            <select
              name="member_id"
              required
              value={memberId}
              onChange={(event) => setMemberId(event.target.value)}
              className={inputClass}
            >
              <option value="">Select a member</option>
              {members.map((member) => (
                <option key={member.member_id} value={member.member_id}>
                  {member.name} - {member.email} (ID {member.member_id})
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-gray-500">
            Current borrowed copies: {borrowed}. Limit per member: {rules.maxBooks} (Settings).
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-medium">
              Loan Date *
              <input
                name="loan_date"
                type="date"
                required
                max={localDateKey()}
                value={loanDate}
                onChange={(event) => setLoanDate(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium">
              Due Date *
              <input
                name="due_date"
                type="date"
                required
                min={loanDate}
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                className={inputClass}
              />
            </label>
          </div>
          {/* Each row becomes a loanitems record in the same transaction. */}
          {items.map((item, index) => (
            <div
              key={item.key}
              className="grid items-end gap-3 rounded-lg bg-gray-50 p-3 sm:grid-cols-[1fr_100px_auto]"
            >
              <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">
                Book {index + 1} *
                <select
                  name={`book_${item.key}`}
                  required
                  value={item.book_id}
                  onChange={(event) => update(item.key, 'book_id', event.target.value)}
                  className={inputClass}
                >
                  <option value="">Select a book</option>
                  {books.map((book) => (
                    <option
                      key={book.book_id}
                      value={book.book_id}
                      disabled={
                        availableCopies(book) < 1 ||
                        items.some(
                          (other) =>
                            other.key !== item.key && Number(other.book_id) === book.book_id
                        )
                      }
                    >
                      {book.book_title} - {availableCopies(book)} available (ID {book.book_id})
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium">
                Quantity *
                <input
                  name={`quantity_${item.key}`}
                  type="number"
                  required
                  min="1"
                  max="100"
                  step="1"
                  value={item.quantity}
                  onChange={(event) => update(item.key, 'quantity', event.target.value)}
                  className={inputClass}
                />
              </label>
              <button
                type="button"
                disabled={items.length === 1}
                onClick={() => setItems(items.filter((row) => row.key !== item.key))}
                className="rounded border px-3 py-2 text-sm text-red-700 disabled:opacity-40"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            disabled={items.length >= Math.min(books.length, 100)}
            onClick={() => {
              setItems([...items, { key: nextKey, book_id: '', quantity: 1 }])
              setNextKey(nextKey + 1)
            }}
            className="text-sm font-medium text-blue-600 hover:underline disabled:opacity-40"
          >
            + Add another book
          </button>
          <p className="text-sm font-medium">Total copies in this loan: {total}</p>
        </fieldset>
        <div className="flex gap-3 border-t pt-4">
          <button
            type="submit"
            disabled={busy || !canIssue}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {busy ? 'Saving...' : 'Issue Loan'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => navigate('/loans')}
            className="rounded-lg border px-4 py-2 text-sm"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
