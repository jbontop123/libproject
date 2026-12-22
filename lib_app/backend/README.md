# Your C++ backend

**React form → Electron IPC → C++ executable → MySQL → C++ JSON reply → React**

Your original program connected using `mysql_init` / `mysql_real_connect`, selected books, inserted and deleted a demonstration book, then prompted for a copy-count update. This version keeps that MySQL C API approach and your prepare/bind/execute pattern. The GUI supplies the inputs instead of terminal prompts. Opening the app never inserts demonstration records.

## Read these files in this order

| File                          | What it does                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| `main.cpp`                    | Reads one request, chooses the operation, commits it, and returns a result or error.  |
| `books.cpp`                   | Your book INSERT, UPDATE, DELETE operations, expanded to use the GUI fields.          |
| `members.cpp`                 | The same pattern for members.                                                         |
| `loans.cpp`                   | Checks stock and borrowing limits, issues loans, returns them, and records payments.  |
| `validation.h`                | Helpers for text, whole numbers, and real calendar dates.                             |
| `database.h` / `database.cpp` | Connection, prepared parameters, SELECT results, transactions, and automatic cleanup. |
| `vendor/nlohmann/json.hpp`    | Third-party JSON parser; you do not need to edit its implementation.                  |

## Example: pressing Add Book

1. React collects `book_title`, `author`, `category`, and `total_copies`.
2. Electron sends `addBook` through a private input pipe to `library_backend.exe`.
3. `main.cpp` calls `saveBook(db, input, false)` in `books.cpp`.
4. `saveBook` validates the fields and calls `db.query()` with SQL containing `?` placeholders and a separate list of values.
5. `database.cpp` calls `mysql_stmt_prepare`, `mysql_stmt_bind_param`, and `mysql_stmt_execute` — the same sequence as your original prepared UPDATE.
6. C++ commits and returns the new `book_id`. React refreshes the records.

`std::unique_ptr` owns a MySQL resource and automatically closes it when the function ends, including when an exception occurs. This replaces repeating `mysql_close`, `mysql_stmt_close`, and `mysql_free_result` in every error branch. If a transaction fails, the Database destructor rolls it back before closing the connection.

## Build and run on this Windows laptop

From `lib_app`:

```powershell
npm.cmd run dev
```

This builds C++ before launching Electron. For only the backend:

```powershell
npm.cmd run build:backend
node scripts/check-db.mjs
```

The build script uses the existing `C:/msys64/ucrt64/bin/g++.exe` and `C:/Program Files/MySQL/MySQL Server 8.0`. On another Windows PC, set `CXX` to a compatible g++ executable and `MYSQL_HOME` to the MySQL installation. Microsoft Visual C++ runtime DLLs required by MySQL must also be installed. This build script targets Windows; macOS/Linux need their own compiler and MySQL client setup.

The output is `backend/bin/library_backend.exe`, with required client DLLs beside it. Electron Builder copies that folder to `resources/backend` outside the app archive. Generated binaries are ignored by Git; source and the JSON header are included in the project. Credentials remain in the ignored `database.local.json` (or configured environment), never in C++ source or command-line arguments.

## Tests

`node scripts/test-library.mjs` now calls the C++ backend for all operations. It uses uniquely marked temporary records, checks invalid input, duplicate email, concurrency, stock limits, history protection, multi-book loans, payments, and returns, and cleans up its own records. Its development-only `mysql2` dependency independently verifies/cleans test data; the running app does not use it.

Existing MySQL records are kept. Books and members referenced by loans cannot be deleted. Returns apply to a whole loan, matching the existing schema. A payment entry records money received, not an online charge.

## Assignment boundary

Database CRUD, validation, and transaction logic now execute in C++. The GUI still uses JavaScript/React/Electron. If your lecturer requires the GUI itself to be C++, confirm that separately. Search and dashboard calculations still use the existing JavaScript implementation; SQL-backed GUI search and SQL reports remain separate assignment improvements.

## References

- [MySQL prepared-statement result binding](https://dev.mysql.com/doc/c-api/8.0/en/mysql-stmt-bind-result.html)
- [JSON for Modern C++ integration](https://json.nlohmann.me/integration/index.html), vendored version 3.11.3 with its MIT license.
- The installed MySQL client license/readme files are copied beside its DLLs during the build.
