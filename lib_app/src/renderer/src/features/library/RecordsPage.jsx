import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Book, User, Bell, Search, Plus, RefreshCw } from 'lucide-react'
import {
  useLibraryData,
  loanStatus,
  refreshLibrary,
  deleteBook,
  deleteMember,
  getBooks,
  getMembers,
  getLoans
} from '../../data/libraryData'

const controlClass =
  'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-blue-600'
export default function RecordsPage() {
  const location = useLocation()
  const kind = location.pathname.split('/')[1]
  const isBook = kind === 'books'
  const isMember = kind === 'members'
  const data = useLibraryData()
  const [params, setParams] = useSearchParams()
  const [message, setMessage] = useState('')
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [searchResult, setSearchResult] = useState({ key: '', revision: -1, rows: [], error: '' })
  const query = params.get('q') || ''
  const filter = params.get('filter') || ''
  const statusFilter = params.get('status') || ''
  const from = params.get('from') || ''
  const to = params.get('to') || ''
  const title = isBook ? 'Books' : isMember ? 'Members' : 'Loans & Circulation'
  const action = isBook ? 'Add Book' : isMember ? 'Add Member' : 'Issue Loan'
  const searchKey = JSON.stringify([kind, query, filter, statusFilter, from, to])
  const searching = searchResult.key !== searchKey || searchResult.revision !== data.revision
  const records = searching ? [] : searchResult.rows
  const searchError = searching ? '' : searchResult.error

  useEffect(
    function () {
      let cancelled = false
      // Wait briefly while typing. Ignore replies for an older search or page.
      const timer = setTimeout(function () {
        let getRecords = getLoans
        if (kind === 'books') getRecords = getBooks
        if (kind === 'members') getRecords = getMembers
        getRecords({ q: query, filter: filter, status: statusFilter, from: from, to: to })
          .then(function (rows) {
            if (!cancelled)
              setSearchResult({ key: searchKey, revision: data.revision, rows: rows, error: '' })
          })
          .catch(function (error) {
            if (!cancelled)
              setSearchResult({
                key: searchKey,
                revision: data.revision,
                rows: [],
                error: error.message
              })
          })
      }, 250)
      return function () {
        cancelled = true
        clearTimeout(timer)
      }
    },
    [kind, query, filter, statusFilter, from, to, searchKey, data.revision]
  )

  function refreshRecords() {
    // Reload related records and SQL summaries; revision triggers the current search again.
    return refreshLibrary()
  }
  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next, { replace: true })
  }
  const pageSize = 10
  const pageCount = Math.max(1, Math.ceil(records.length / pageSize))
  const page = Math.min(pageCount, Math.max(1, Math.floor(Number(params.get('page'))) || 1))
  const shown = records.slice((page - 1) * pageSize, page * pageSize)
  const options = isBook
    ? [...new Set(data.books.map((book) => book.category || 'Uncategorized'))].sort()
    : [...new Set(data.members.map((member) => member.city || 'Not provided'))].sort()
  const columns = isBook
    ? 'grid-cols-[2fr_0.5fr_1.2fr_0.6fr_0.7fr_0.9fr_1fr]'
    : isMember
      ? 'grid-cols-[2fr_0.5fr_1.2fr_1fr_1fr]'
      : 'grid-cols-[0.5fr_2fr_1.3fr_1fr_1fr_0.5fr_0.8fr_1fr]'
  const grid = `grid ${columns} items-center gap-4 px-4`
  const headers = isBook
    ? ['Book', 'ID', 'Category', 'Total', 'Available', 'Status', 'Actions']
    : isMember
      ? ['Member', 'ID', 'Phone', 'City', 'Actions']
      : [
          'ID',
          'Books / Quantity',
          'Member',
          'Loan Date',
          'Due Date',
          'Quantity',
          'Status',
          'Actions'
        ]
  async function remove() {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      let result
      if (isBook) {
        result = await deleteBook(selected.book_id)
      } else {
        result = await deleteMember(selected.member_id)
      }
      setSelected(null)
      setMessage(`Record deleted.${result.refreshed ? '' : ' Refresh to update the list.'}`)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <header className="flex min-h-[72px] flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-white px-6 py-3">
        <div>
          <p className="text-xs text-gray-500">Library / {title}</p>
          <h1 className="mt-1 text-xl font-bold">{title}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Link
            to="/notification"
            aria-label="Notifications"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Bell size={20} aria-hidden="true" />
          </Link>
          <Link
            to="/userprof"
            aria-label="Profile"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <User size={20} aria-hidden="true" />
          </Link>
        </div>
      </header>
      <div role="main" className="space-y-4 p-4 lg:p-6">
        {!isBook && !isMember && (
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ['Active Loans', data.summary.active_loans],
              ['Due in Next 7 Days', data.summary.due_soon],
              ['Overdue Loans', data.summary.overdue_loans]
            ].map(([label, count]) => (
              <div key={label} className="rounded-lg border border-gray-200 bg-white p-4">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="text-xl font-bold">{count}</p>
              </div>
            ))}
          </div>
        )}
        <div className="rounded-xl border border-gray-200 bg-white p-4 lg:p-6">
          {/* All controls act on live records; the URL keeps the current filters. */}
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-gray-300 px-3 py-2">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                aria-label={`Search ${kind}`}
                placeholder={
                  isBook
                    ? 'Search title, author, or ID...'
                    : isMember
                      ? 'Search name, email, phone, or ID...'
                      : 'Search book, member, or loan ID...'
                }
                value={query}
                onChange={(event) => setFilter('q', event.target.value)}
                className="min-w-0 w-full text-sm outline-none"
              />
            </label>
            {(isBook || isMember) && (
              <select
                aria-label={isBook ? 'Category' : 'City'}
                value={filter}
                onChange={(event) => setFilter('filter', event.target.value)}
                className={controlClass}
              >
                <option value="">{isBook ? 'All categories' : 'All cities'}</option>
                {options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            )}
            {!isMember && (
              <select
                aria-label="Status"
                value={statusFilter}
                onChange={(event) => setFilter('status', event.target.value)}
                className={controlClass}
              >
                <option value="">All statuses</option>
                {(isBook ? ['available', 'unavailable'] : ['On loan', 'Overdue', 'Returned']).map(
                  (status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  )
                )}
              </select>
            )}
            {!isBook && !isMember && (
              <>
                <label className="flex flex-col gap-1 text-xs">
                  Due from
                  <input
                    type="date"
                    value={from}
                    onChange={(event) => setFilter('from', event.target.value)}
                    className={controlClass}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  Due through
                  <input
                    type="date"
                    min={from}
                    value={to}
                    onChange={(event) => setFilter('to', event.target.value)}
                    className={controlClass}
                  />
                </label>
              </>
            )}
            <Link
              to={`/${kind}/new`}
              className="ml-auto flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus size={16} aria-hidden="true" />
              {action}
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-500">
            <span>
              {searching
                ? 'Searching...'
                : searchError
                  ? 'Search failed'
                  : `${records.length} matching ${kind}`}
            </span>
            <button
              type="button"
              disabled={busy || data.loading}
              onClick={refreshRecords}
              className="flex items-center gap-1 text-blue-600 disabled:opacity-50"
            >
              <RefreshCw size={12} />
              {data.loading ? 'Refreshing...' : 'Refresh'}
            </button>
            {params.size > 0 && (
              <button
                type="button"
                onClick={() => setParams({})}
                className="text-blue-600 underline"
              >
                Clear filters
              </button>
            )}
          </div>
          {(message || location.state?.message) && (
            <p role="status" className="mt-3 rounded bg-blue-50 p-3 text-sm text-blue-800">
              {message || location.state.message}
            </p>
          )}
          {searchError && (
            <p role="alert" className="mt-3 rounded bg-red-50 p-3 text-sm text-red-700">
              {searchError} Use Refresh to try again.
            </p>
          )}
          {selected && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4">
              <p className="text-sm">
                Permanently delete {selected.book_title || selected.name}? Records with loan history
                cannot be deleted.
              </p>
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  disabled={busy || data.loading}
                  onClick={remove}
                  className="rounded bg-red-600 px-3 py-2 text-sm text-white disabled:opacity-50"
                >
                  {busy ? 'Deleting...' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setSelected(null)}
                  className="text-sm underline"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
          <div className="mt-5 overflow-x-auto rounded-lg border border-gray-200">
            <div
              role="table"
              aria-label={title}
              className={isBook ? 'min-w-[900px]' : isMember ? 'min-w-[760px]' : 'min-w-[1100px]'}
            >
              <div role="rowgroup" className="bg-gray-50">
                <div role="row" className={`${grid} py-3 text-xs font-semibold`}>
                  {headers.map((header) => (
                    <div role="columnheader" key={header}>
                      {header}
                    </div>
                  ))}
                </div>
              </div>
              <div role="rowgroup">
                {shown.map((row) => {
                  const id = row.book_id || row.member_id || row.loan_id
                  const available = isBook ? row.available_copies : 0
                  const member =
                    !isBook && !isMember
                      ? data.members.find((item) => item.member_id === row.member_id)
                      : null
                  return (
                    <div
                      role="row"
                      key={isBook ? row.book_id : isMember ? row.member_id : row.loan_id}
                      className={`${grid} border-t border-gray-100 py-3 text-xs`}
                    >
                      {isBook || isMember ? (
                        <>
                          <div role="cell" className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-8 shrink-0 items-center justify-center rounded bg-slate-800 text-white">
                              {isBook ? <Book size={18} /> : <User size={18} />}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold">
                                {isBook ? row.book_title : row.name}
                              </p>
                              <p className="break-words text-gray-500">
                                {isBook ? row.author : row.email}
                              </p>
                            </div>
                          </div>
                          <div role="cell">{id}</div>
                          {isBook ? (
                            <>
                              <div role="cell">{row.category || 'Uncategorized'}</div>
                              <div role="cell">{row.total_copies}</div>
                              <div role="cell">{available}</div>
                              <div role="cell">
                                <span
                                  className={`rounded-full px-2 py-1 text-[10px] ${available > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}
                                >
                                  {available > 0 ? 'Available' : 'Unavailable'}
                                </span>
                              </div>
                            </>
                          ) : (
                            <>
                              <div role="cell" className="break-words">
                                {row.phone_number || 'Not provided'}
                              </div>
                              <div role="cell">{row.city || 'Not provided'}</div>
                            </>
                          )}
                          <div role="cell" className="flex flex-wrap gap-3">
                            <Link
                              to={`/${kind}/${id}/edit`}
                              className="font-medium text-blue-600 hover:underline"
                            >
                              Edit
                            </Link>
                            <button
                              type="button"
                              disabled={busy || data.loading}
                              onClick={() => {
                                setSelected(row)
                                setMessage('')
                              }}
                              className="text-red-700 hover:underline disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div role="cell">{row.loan_id}</div>
                          <div role="cell" className="space-y-1">
                            {data.loanitems
                              .filter((item) => item.loan_id === row.loan_id)
                              .map((item) => (
                                <p key={item.item_id}>
                                  {data.books.find((book) => book.book_id === item.book_id)
                                    ?.book_title || `Book ${item.book_id}`}{' '}
                                  <span className="text-gray-500">x {item.quantity}</span>
                                </p>
                              ))}
                          </div>
                          <div role="cell" className="min-w-0">
                            <p className="font-medium">{member?.name}</p>
                            <p className="break-words text-gray-500">{member?.email}</p>
                          </div>
                          <div role="cell">{row.loan_date}</div>
                          <div role="cell">{row.due_date}</div>
                          <div role="cell">{row.total_quantity}</div>
                          <div role="cell">
                            <span
                              className={`rounded-full px-2 py-1 text-[10px] ${loanStatus(row) === 'Returned' ? 'bg-emerald-50 text-emerald-700' : loanStatus(row) === 'Overdue' ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`}
                            >
                              {loanStatus(row)}
                            </span>
                          </div>
                          <div role="cell">
                            <Link
                              to={`/loans/${row.loan_id}`}
                              className="text-blue-600 hover:underline"
                            >
                              {row.return_date ? 'Details / Payments' : 'Return / Details'}
                            </Link>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
            {searching && (
              <p role="status" className="p-6 text-center text-sm text-gray-500">
                Searching records...
              </p>
            )}
            {!searching && !searchError && !records.length && (
              <p className="p-6 text-center text-sm text-gray-500">
                {data[kind].length
                  ? 'No records match your filters.'
                  : `No ${kind} yet. Use ${action} to get started.`}
              </p>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
            <span>
              Page {page} of {pageCount}
            </span>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  const next = new URLSearchParams(params)
                  next.set('page', String(page - 1))
                  setParams(next)
                }}
                className="text-blue-600 disabled:text-gray-300"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pageCount}
                onClick={() => {
                  const next = new URLSearchParams(params)
                  next.set('page', String(page + 1))
                  setParams(next)
                }}
                className="text-blue-600 disabled:text-gray-300"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
