# Backend code

The active JavaScript backend is in `src/main/database/`:

- `client.mjs` connects to MySQL and contains `execute`, `select`, `selectOne`, `testConnection`, and `transaction`.
- `library.mjs` contains the functions for the app buttons: `addBook`, `updateBook`, `deleteBook`, `addMember`, `updateMember`, `deleteMember`, `issueLoan`, `returnLoan`, and `recordPayment`. `getLibrary` loads the records for the pages.

The existing `config.mjs` reads your database settings. Keep your password in `database.local.json` or the environment settings.

## Calling functions from a button

Import from `src/renderer/src/data/libraryData.js` in your React page. This file handles Electron calls and refreshes the shared page data after a successful change.

```js
import { getBooks, addBook, deleteBook } from '../../data/libraryData'

function refreshBooks() {
  return getBooks().catch(function (error) {
    setError(error.message)
  })
}

function removeBook(bookId) {
  return deleteBook(bookId)
    .then(function (result) {
      if (!result.refreshed) setError('Book deleted. Refresh to see the change.')
    })
    .catch(function (error) {
      setError(error.message)
    })
}
```

`setError` is your page's existing React state setter. Connect the refresh button with `onClick={refreshBooks}`. `getBooks()` also returns the book rows if you need them.

Read functions: `getBooks`, `getMembers`, `getLoans`, `getLoanItems`, `getFinePayments`.

Pass filters to search in MySQL: `getBooks({ q: 'history', filter: 'History', status: 'available' })`. Members support text and a city filter. Loans support text, status, and inclusive `from` / `to` due dates. These filtered reads return matching rows without replacing the full shared catalogue. Calling the read functions without filters still refreshes the shared records.

The search box and dropdowns use parameterized SQL in `library.mjs`. The dashboard cards and loan totals use SQL `COUNT` and `SUM`; the Books by Category chart uses `SUM(total_copies)` grouped by category. Blank categories appear as Uncategorized. The full refresh returns these results in `summary` alongside the five record arrays.

Button functions: `addBook`, `updateBook`, `deleteBook`, `addMember`, `updateMember`, `deleteMember`, `issueLoan`, `returnLoan`, `recordPayment`. Reads reject on failure. Writes reject if saving fails; if saving succeeds but refreshing fails, they return `refreshed: false` so the app does not accidentally repeat the write.

## Example: Add Book

1. The form sends its fields through `window.api.library.addBook`.
2. Electron calls `addBook` in `library.mjs`.
3. The function checks the fields and calls `execute` from `client.mjs`.
4. MySQL inserts the book. The question marks in the SQL receive values from the separate array.
5. `.then()` receives the result when MySQL finishes. The function returns the new book ID and the app refreshes its records.

A transaction saves related queries together. If any query fails, it undoes that operation. This is used when issuing loans so a partial loan cannot be saved.

From `lib_app`:

```powershell
npm.cmd run dev
npm.cmd run check:db
npm.cmd run test:backend
npm.cmd run build
```

The connection check only reads records. The integration test creates temporary records and removes them after checking the button functions. The old C++ sources in this folder are inactive and are no longer built or packaged.
