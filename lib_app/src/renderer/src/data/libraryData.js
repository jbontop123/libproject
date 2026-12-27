import { useSyncExternalStore } from 'react'

// Electron calls library.mjs, which uses client.mjs to connect to MySQL.
let snapshot = {
  books: [],
  members: [],
  loans: [],
  loanitems: [],
  fine_payments: [],
  summary: {
    total_titles: 0,
    total_copies: 0,
    active_loans: 0,
    overdue_loans: 0,
    due_soon: 0,
    categories: []
  },
  revision: 0,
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
  pending = Promise.resolve()
    .then(function () {
      if (!window.api?.library)
        throw new Error('Open the Electron app with npm run dev to access MySQL.')
      return window.api.library.load()
    })
    .then(function (result) {
      if (!result.ok) throw new Error(result.error)
      publish({ ...result.data, loaded: true, revision: snapshot.revision + 1 })
      return true
    })
    .catch(function (error) {
      publish({ error: error.message })
      return false
    })
    .finally(function () {
      publish({ loading: false })
      pending = undefined
    })
  return pending
}

// A fresh read follows every successful write, even if a previous read was in progress.
function mutateLibrary(operation, input) {
  return Promise.resolve()
    .then(function () {
      const method = window.api?.library?.[operation]
      if (!method) throw new Error('Restart Electron to load the updated database functions.')
      return method(input)
    })
    .then(function (result) {
      if (!result.ok) throw new Error(result.error)
      return Promise.resolve(pending)
        .then(refreshLibrary)
        .then(function (refreshed) {
          return { ...result.data, refreshed: refreshed }
        })
    })
}

// Reads return the requested rows and update every page's shared data.
function getRecords(name) {
  return refreshLibrary().then(function (loaded) {
    if (!loaded) throw new Error(snapshot.error)
    return snapshot[name]
  })
}

// Filtered reads return their own results; they never replace the full catalogue.
function searchRecords(kind, filters) {
  return Promise.resolve()
    .then(function () {
      if (!window.api?.library?.search) throw new Error('Restart Electron to load SQL search.')
      return window.api.library.search({ ...filters, kind: kind })
    })
    .then(function (result) {
      if (!result.ok) throw new Error(result.error)
      return result.data
    })
}

export function getBooks(filters) {
  if (filters !== undefined) return searchRecords('books', filters)
  return getRecords('books')
}

export function getMembers(filters) {
  if (filters !== undefined) return searchRecords('members', filters)
  return getRecords('members')
}

export function getLoans(filters) {
  if (filters !== undefined) return searchRecords('loans', filters)
  return getRecords('loans')
}

export function getLoanItems() {
  return getRecords('loanitems')
}

export function getFinePayments() {
  return getRecords('fine_payments')
}

// Button functions: save the change, then refresh the page data automatically.
export function addBook(book) {
  return mutateLibrary('addBook', book)
}

export function updateBook(book) {
  return mutateLibrary('updateBook', book)
}

export function deleteBook(bookId) {
  return mutateLibrary('deleteBook', bookId)
}

export function addMember(member) {
  return mutateLibrary('addMember', member)
}

export function updateMember(member) {
  return mutateLibrary('updateMember', member)
}

export function deleteMember(memberId) {
  return mutateLibrary('deleteMember', memberId)
}

export function issueLoan(loan) {
  return mutateLibrary('issueLoan', loan)
}

export function returnLoan(loan) {
  return mutateLibrary('returnLoan', loan)
}

export function recordPayment(payment) {
  return mutateLibrary('recordPayment', payment)
}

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
