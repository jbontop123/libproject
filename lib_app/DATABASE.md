# Local MySQL connection

The backend is now C++. See [backend/README.md](backend/README.md) for the file guide and request flow. Electron only forwards named requests; `backend/*.cpp` performs SQL, validation, and transactions. Run `npm.cmd run dev` to build C++ and start the app.

Development reads `database.local.json` from the `lib_app` folder. This file is ignored by Git and excluded from installers. Do not copy it into renderer code. You can instead provide DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME through the environment or a local `.env` file.

Restart Electron after changing credentials. Run `node scripts/check-db.mjs` from `lib_app` to check the connection without changing any records.

In a packaged application, put `database.local.json` in Electron's user-data folder for this app. The target computer must have access to the configured MySQL server. The installer does not create or migrate database tables.

Books, Members, Loans, and dashboard data load from MySQL through named preload methods. Connection errors are shown with a Retry button; failed loads never fall back to sample data. Use Refresh on a records page to reload after external database changes.

## Local MVP workflows

- Books: Add Book opens a dedicated form; Edit updates a record; Delete requires confirmation. Available copies are calculated from unreturned loans.
- Members: Add Member opens a dedicated form; Edit and confirmed Delete are available. Email addresses must be unique.
- Loans: Issue Loan opens a form for a member, dates, and one or more books with quantities. Database transactions check availability and the configured borrowing limit before saving the loan and all its items together.
- Open a loan's details to confirm a return or record an already received fine payment. A return covers all copies in that loan because the existing schema has one return date per loan. Payment entry records money received; it does not charge a card. Fine estimates use current local rules per loan, not historical rates.
- Catalog search, filters, pagination, and dashboard totals use live records. Successful writes refresh the shared data.

Inputs are validated in the C++ backend and SQL values use prepared statements. Books and members with loan history cannot be deleted. Existing database records are kept; the app does not seed demonstration data.

This is a local single-operator MVP. Account authentication, email delivery, online renewals, staff permissions, and integrations are not implemented. Notification preferences are stored only; they do not send messages.

Settings still uses local device storage, separate from MySQL. Keep the existing schema unchanged. Do not rerun the supplied seed inserts on an existing database.

## Verification

Run `npm run lint` and `npm run build`. `node scripts/test-library.mjs` exercises database validation, CRUD, concurrent borrowing, multi-book transactions, returns, and payments using uniquely marked temporary records and removes them afterward. `electron scripts/electron-mvp-test.cjs` exercises the forms against the built app and removes its temporary records. These integration tests require the local database connection. On Windows, unset `ELECTRON_RUN_AS_NODE` before invoking Electron.
