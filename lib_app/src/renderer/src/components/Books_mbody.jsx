import { useState } from 'react'
import { Book } from 'lucide-react'
import { useLibraryData, availableCopies, deleteBook } from '../data/libraryData'
const columns = 'grid grid-cols-[2fr_0.6fr_1.3fr_0.7fr_0.8fr_1fr_0.8fr] items-center gap-4 px-4'

const Books_mbody = () => {
  const { books, loading } = useLibraryData()
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function confirmDelete() {
    setBusy(true)
    try {
      const result = await deleteBook(selected.book_id)
      setSelected(null)
      setMessage(
        result.refreshed
          ? 'Book deleted.'
          : 'Book deleted, but the list could not refresh. Use Retry connection.'
      )
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <p role="status" className="mb-2 text-sm text-gray-600">
        {message}
      </p>
      {selected && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4">
          <p>
            Delete “{selected.book_title}” (ID {selected.book_id})? This permanently removes the
            book record.
          </p>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={confirmDelete}
              className="rounded bg-red-600 px-3 py-2 text-sm text-white disabled:opacity-50"
            >
              {busy ? 'Deleting…' : 'Confirm Delete'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setSelected(null)}
              className="rounded border px-3 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <header
          className={`${columns} border-b border-gray-200 bg-gray-50 py-3 text-xs font-semibold`}
        >
          <div>Book</div>
          <div>Book ID</div>
          <div>Category</div>
          <div>Total Copies</div>
          <div>Available</div>
          <div>Status</div>
          <div>Actions</div>
        </header>
        {books.length === 0 && (
          <p className="p-4 text-sm text-gray-500">No books yet. Use Add Books to create one.</p>
        )}
        {books.map((item) => {
          const available = availableCopies(item)
          return (
            <div
              key={item.book_id}
              className={`${columns} border-b border-gray-100 py-3 text-xs last:border-b-0`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-8 shrink-0 items-center justify-center rounded bg-slate-800 text-white">
                  <Book size={20} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{item.book_title}</p>
                  <p className="mt-0.5 text-xs text-gray-500">{item.author}</p>
                </div>
              </div>
              <div>{item.book_id}</div>
              <div>{item.category || 'Uncategorized'}</div>
              <div>{item.total_copies}</div>
              <div>{available}</div>
              <div>
                <span
                  className={`inline-block rounded-full px-2 py-1 font-medium ${available > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}
                >
                  {available > 0 ? 'Available' : 'Unavailable'}
                </span>
              </div>
              <div>
                <button
                  type="button"
                  disabled={busy || loading}
                  onClick={() => {
                    setSelected(item)
                    setMessage('')
                  }}
                  className="rounded border border-red-200 px-2 py-1 text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
export default Books_mbody
