import { useSyncExternalStore } from 'react'

// Electron forwards requests to C++; only the C++ backend connects to MySQL.
let snapshot = {
  books: [],
  members: [],
  loans: [],
  loanitems: [],
  fine_payments: [],
  loading: true,
  error: '',
  loaded: false
}
const listeners = new Set()
let pending
function publish(update) {
  snapshot = { ...snapshot, ...update }
  for (const listener of listeners) listener()
}
function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export function useLibraryData() {
  return useSyncExternalStore(subscribe, () => snapshot)
}

export function refreshLibrary() {
  if (pending) return pending
  publish({ loading: true, error: '' })
  pending = Promise.resolve().then(async () => {
    try {
      if (!window.api?.library)
        throw new Error('Open the Electron app with npm run dev to access MySQL.')
      const result = await window.api.library.load()
      if (!result.ok) throw new Error(result.error)
      publish({ ...result.data, loaded: true })
      return true
    } catch (error) {
      publish({ error: error.message })
      return false
    } finally {
      publish({ loading: false })
      pending = undefined
    }
  })
  return pending
}

// A fresh read follows every successful write, even if a previous read was in progress.
export async function mutateLibrary(operation, input) {
  const method = window.api?.library?.[operation]
  if (!method) throw new Error('Restart Electron to load the updated database functions.')
  const result = await method(input)
  if (!result.ok) throw new Error(result.error)
  if (pending) await pending
  return { ...result.data, refreshed: await refreshLibrary() }
}
export const addBook = (input) => mutateLibrary('addBook', input)
export const deleteBook = (input) => mutateLibrary('deleteBook', input)

export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export function loanStatus(loan, today = localDateKey()) {
  if (loan.return_date !== null) return 'Returned'
  return loan.due_date < today ? 'Overdue' : 'On loan'
}
export function availableCopies(book) {
  const activeIds = new Set(
    snapshot.loans.filter((loan) => loan.return_date === null).map((loan) => loan.loan_id)
  )
  return (
    book.total_copies -
    snapshot.loanitems
      .filter((item) => item.book_id === book.book_id && activeIds.has(item.loan_id))
      .reduce((sum, item) => sum + item.quantity, 0)
  )
}
