import { createPool, execute, select, selectOne, testConnection, transaction } from './client.mjs'
import { readDatabaseConfig } from './config.mjs'
export { readDatabaseConfig } from './config.mjs'

// Load the five tables used by the dashboard and record pages.
export function getLibrary(pool) {
  return transaction(
    pool,
    function (connection) {
      // Start the five reads. Promise.all waits until every result is ready.
      const books = select(
        connection,
        'SELECT book_id, book_title, author, category, total_copies FROM books ORDER BY book_id DESC'
      )
      const members = select(
        connection,
        'SELECT member_id, name, email, phone_number, city FROM members ORDER BY member_id'
      )
      const loans = select(
        connection,
        'SELECT loan_id, member_id, loan_date, due_date, return_date, total_quantity FROM loans ORDER BY loan_id DESC'
      )
      const loanItems = select(
        connection,
        'SELECT item_id, loan_id, book_id, quantity FROM loanitems ORDER BY item_id'
      )
      const payments = select(
        connection,
        'SELECT payment_id, amount, loan_id, payment_date FROM fine_payments ORDER BY payment_id'
      )
      const summary = getSummary(connection)

      return Promise.all([books, members, loans, loanItems, payments, summary]).then(function ([
        books,
        members,
        loans,
        loanItems,
        payments,
        summary
      ]) {
        return {
          books: books,
          members: members,
          loans: loans,
          loanitems: loanItems,
          fine_payments: payments,
          summary: summary
        }
      })
    },
    true
  )
}

// Dashboard totals and books per category are calculated by MySQL.
export function getSummary(connection) {
  const today = getToday()
  const books = selectOne(
    connection,
    `
    SELECT COUNT(*) AS total_titles, COALESCE(SUM(total_copies), 0) AS total_copies
    FROM books`
  )
  const loans = selectOne(
    connection,
    `
    SELECT
      COALESCE(SUM(return_date IS NULL), 0) AS active_loans,
      COALESCE(SUM(return_date IS NULL AND due_date < ?), 0) AS overdue_loans,
      COALESCE(SUM(return_date IS NULL AND due_date >= ? AND due_date < DATE_ADD(?, INTERVAL 7 DAY)), 0) AS due_soon
    FROM loans`,
    [today, today, today]
  )
  const categories = select(
    connection,
    `
    SELECT COALESCE(NULLIF(TRIM(category), ''), 'Uncategorized') AS category,
      COUNT(*) AS total_titles, SUM(total_copies) AS total_copies
    FROM books
    GROUP BY COALESCE(NULLIF(TRIM(category), ''), 'Uncategorized')
    ORDER BY category`
  )
  return Promise.all([books, loans, categories]).then(function ([books, loans, categories]) {
    return { ...books, ...loans, categories: categories }
  })
}

// Only fixed SQL fragments are joined here. Every search/filter value uses ?.
export function searchRecords(pool, input) {
  checkInput(input && typeof input === 'object' && !Array.isArray(input), 'Invalid search request.')
  checkInput(['books', 'members', 'loans'].includes(input.kind), 'Invalid record type.')
  const query = readText({ q: input.q ?? '' }, 'q', 200, false)
  const filter = readText({ filter: input.filter ?? '' }, 'filter', 100, false)
  const status = readText({ status: input.status ?? '' }, 'status', 20, false)
  // Treat %, _ and ! as literal characters typed by the user, not wildcards.
  const pattern = '%' + query.replace(/[!%_]/g, '!$&') + '%'
  const values = []
  let sql

  if (input.kind === 'books') {
    checkInput(['', 'available', 'unavailable'].includes(status), 'Invalid book status.')
    sql = `SELECT * FROM (
      SELECT b.book_id, b.book_title, b.author, b.category, b.total_copies,
        b.total_copies - COALESCE((
          SELECT SUM(li.quantity) FROM loanitems li
          JOIN loans l ON l.loan_id = li.loan_id
          WHERE li.book_id = b.book_id AND l.return_date IS NULL
        ), 0) AS available_copies
      FROM books b
    ) AS catalog WHERE 1=1`
    if (query) {
      sql +=
        " AND (book_title LIKE ? ESCAPE '!' OR author LIKE ? ESCAPE '!' OR CAST(book_id AS CHAR) LIKE ? ESCAPE '!' OR category LIKE ? ESCAPE '!')"
      values.push(pattern, pattern, pattern, pattern)
    }
    if (filter) {
      sql += " AND COALESCE(NULLIF(category, ''), 'Uncategorized') = ?"
      values.push(filter)
    }
    if (status === 'available') sql += ' AND available_copies > 0'
    if (status === 'unavailable') sql += ' AND available_copies <= 0'
    sql += ' ORDER BY book_id DESC'
  } else if (input.kind === 'members') {
    checkInput(status === '', 'Member status is not supported.')
    sql = 'SELECT member_id, name, email, phone_number, city FROM members WHERE 1=1'
    if (query) {
      sql +=
        " AND (name LIKE ? ESCAPE '!' OR email LIKE ? ESCAPE '!' OR phone_number LIKE ? ESCAPE '!' OR CAST(member_id AS CHAR) LIKE ? ESCAPE '!' OR city LIKE ? ESCAPE '!')"
      values.push(pattern, pattern, pattern, pattern, pattern)
    }
    if (filter) {
      sql += " AND COALESCE(NULLIF(city, ''), 'Not provided') = ?"
      values.push(filter)
    }
    sql += ' ORDER BY member_id'
  } else {
    checkInput(['', 'On loan', 'Overdue', 'Returned'].includes(status), 'Invalid loan status.')
    sql =
      'SELECT l.loan_id, l.member_id, l.loan_date, l.due_date, l.return_date, l.total_quantity FROM loans l WHERE 1=1'
    if (query) {
      sql += ` AND (CAST(l.loan_id AS CHAR) LIKE ? ESCAPE '!'
        OR EXISTS (SELECT 1 FROM members m WHERE m.member_id = l.member_id
          AND (m.name LIKE ? ESCAPE '!' OR m.email LIKE ? ESCAPE '!'))
        OR EXISTS (SELECT 1 FROM loanitems li JOIN books b ON b.book_id = li.book_id
          WHERE li.loan_id = l.loan_id AND b.book_title LIKE ? ESCAPE '!'))`
      values.push(pattern, pattern, pattern, pattern)
    }
    if (status === 'Returned') sql += ' AND l.return_date IS NOT NULL'
    if (status === 'On loan') {
      sql += ' AND l.return_date IS NULL AND l.due_date >= ?'
      values.push(getToday())
    }
    if (status === 'Overdue') {
      sql += ' AND l.return_date IS NULL AND l.due_date < ?'
      values.push(getToday())
    }
    const from = input.from ?? ''
    const to = input.to ?? ''
    if (from) {
      sql += ' AND l.due_date >= ?'
      values.push(readDate({ from: from }, 'from'))
    }
    if (to) {
      sql += ' AND l.due_date <= ?'
      values.push(readDate({ to: to }, 'to'))
    }
    checkInput(!from || !to || from <= to, 'The end date must not be before the start date.')
    sql += ' ORDER BY l.loan_id DESC'
  }
  return select(pool, sql, values)
}

// Add Book button: check the fields, insert the book, return its new ID.
export function addBook(pool, input) {
  const title = readText(input, 'book_title', 100)
  const author = readText(input, 'author', 100)
  const category = readText(input, 'category', 50, false) || null
  const copies = readWholeNumber(input.total_copies, 'Total copies', 0)

  return execute(
    pool,
    'INSERT INTO books (book_title,author,category,total_copies) VALUES (?,?,?,?)',
    [title, author, category, copies]
  ).then(function (result) {
    return { book_id: result.insertId }
  })
}

export function updateBook(pool, input) {
  const bookId = readWholeNumber(input?.book_id, 'Book ID')
  const title = readText(input, 'book_title', 100)
  const author = readText(input, 'author', 100)
  const category = readText(input, 'category', 50, false) || null
  const copies = readWholeNumber(input.total_copies, 'Total copies', 0)

  return transaction(pool, function (connection) {
    // Lock this book while checking how many copies are on loan.
    return selectOne(connection, 'SELECT book_id FROM books WHERE book_id=? FOR UPDATE', [bookId])
      .then(function (book) {
        checkInput(book, 'Book not found.')
        return selectOne(
          connection,
          'SELECT COALESCE(SUM(li.quantity),0) AS borrowed FROM loanitems li JOIN loans l ON l.loan_id=li.loan_id WHERE li.book_id=? AND l.return_date IS NULL',
          [bookId]
        )
      })
      .then(function (used) {
        checkInput(
          copies >= used.borrowed,
          used.borrowed + ' copies are currently on loan. Return them before reducing total copies.'
        )
        return execute(
          connection,
          'UPDATE books SET book_title=?,author=?,category=?,total_copies=? WHERE book_id=?',
          [title, author, category, copies, bookId]
        )
      })
      .then(function () {
        return { book_id: bookId }
      })
  })
}

export function deleteBook(pool, input) {
  const bookId = readWholeNumber(input, 'Book ID')
  // MySQL prevents deletion when the book has loan history.
  return execute(pool, 'DELETE FROM books WHERE book_id=?', [bookId]).then(function (result) {
    checkInput(result.affectedRows > 0, 'Book not found. Refresh the list.')
    return { book_id: bookId }
  })
}

export function addMember(pool, input) {
  const name = readText(input, 'name', 50)
  const email = readText(input, 'email', 100)
  const phone = readText(input, 'phone_number', 25, false) || null
  const city = readText(input, 'city', 25, false) || null
  checkInput(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid email address.')

  return execute(pool, 'INSERT INTO members (name,email,phone_number,city) VALUES (?,?,?,?)', [
    name,
    email,
    phone,
    city
  ]).then(function (result) {
    return { member_id: result.insertId }
  })
}

export function updateMember(pool, input) {
  const memberId = readWholeNumber(input?.member_id, 'Member ID')
  const name = readText(input, 'name', 50)
  const email = readText(input, 'email', 100)
  const phone = readText(input, 'phone_number', 25, false) || null
  const city = readText(input, 'city', 25, false) || null
  checkInput(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid email address.')

  return execute(
    pool,
    'UPDATE members SET name=?,email=?,phone_number=?,city=? WHERE member_id=?',
    [name, email, phone, city, memberId]
  ).then(function (result) {
    checkInput(result.affectedRows > 0, 'Member not found.')
    return { member_id: memberId }
  })
}

export function deleteMember(pool, input) {
  const memberId = readWholeNumber(input, 'Member ID')
  return execute(pool, 'DELETE FROM members WHERE member_id=?', [memberId]).then(function (result) {
    checkInput(result.affectedRows > 0, 'Member not found.')
    return { member_id: memberId }
  })
}

// Issue Loan button: check dates, the member's limit, and each book's stock.
export function issueLoan(pool, input) {
  const memberId = readWholeNumber(input?.member_id, 'Member ID')
  const loanDate = readDate(input, 'loan_date')
  const dueDate = readDate(input, 'due_date')
  checkInput(loanDate <= getToday(), 'The loan date cannot be in the future.')
  checkInput(dueDate >= loanDate, 'The due date cannot be before the loan date.')
  let limit = 100
  if (input.max_books !== undefined) {
    limit = readWholeNumber(input.max_books, 'Borrowing limit', 1, 100)
  }
  checkInput(
    Array.isArray(input.items) && input.items.length > 0 && input.items.length <= 100,
    'Select between 1 and 100 books.'
  )

  const items = []
  let total = 0
  for (const item of input.items) {
    const bookId = readWholeNumber(item?.book_id, 'Book ID')
    const quantity = readWholeNumber(item?.quantity, 'Quantity', 1, 100)
    for (const previous of items) {
      checkInput(
        previous.book_id !== bookId,
        'Select each book only once; use Quantity for extra copies.'
      )
    }
    items.push({ book_id: bookId, quantity: quantity })
    total += quantity
  }
  checkInput(total <= 100, 'A loan cannot contain more than 100 copies.')
  // Always lock books in ID order when two loans are submitted together.
  items.sort(function (a, b) {
    return a.book_id - b.book_id
  })

  return transaction(pool, function (connection) {
    let loanId
    return selectOne(connection, 'SELECT member_id FROM members WHERE member_id=? FOR UPDATE', [
      memberId
    ])
      .then(function (member) {
        checkInput(member, 'Member not found.')
        return selectOne(
          connection,
          'SELECT COALESCE(SUM(total_quantity),0) AS borrowed FROM loans WHERE member_id=? AND return_date IS NULL',
          [memberId]
        )
      })
      .then(function (active) {
        checkInput(
          active.borrowed + total <= limit,
          'This member already has ' +
            active.borrowed +
            ' copies on loan. The borrowing limit is ' +
            limit +
            '.'
        )
        // Chain the checks so each one finishes before the next starts.
        let checks = Promise.resolve()
        for (const item of items) {
          checks = checks.then(function () {
            return checkBookStock(connection, item)
          })
        }
        return checks
      })
      .then(function () {
        return execute(
          connection,
          'INSERT INTO loans (member_id,loan_date,due_date,return_date,total_quantity) VALUES (?,?,?,NULL,?)',
          [memberId, loanDate, dueDate, total]
        )
      })
      .then(function (loan) {
        loanId = loan.insertId
        let inserts = Promise.resolve()
        for (const item of items) {
          inserts = inserts.then(function () {
            return execute(
              connection,
              'INSERT INTO loanitems (loan_id,book_id,quantity) VALUES (?,?,?)',
              [loanId, item.book_id, item.quantity]
            )
          })
        }
        return inserts
      })
      .then(function () {
        return { loan_id: loanId }
      })
  })
}

function checkBookStock(connection, item) {
  return selectOne(
    connection,
    'SELECT book_title,total_copies FROM books WHERE book_id=? FOR UPDATE',
    [item.book_id]
  ).then(function (book) {
    checkInput(book, 'A selected book no longer exists.')
    return selectOne(
      connection,
      'SELECT COALESCE(SUM(li.quantity),0) AS borrowed FROM loanitems li JOIN loans l ON l.loan_id=li.loan_id WHERE li.book_id=? AND l.return_date IS NULL',
      [item.book_id]
    ).then(function (used) {
      const available = book.total_copies - used.borrowed
      checkInput(
        item.quantity <= available,
        book.book_title + ' has only ' + available + ' available copies.'
      )
    })
  })
}

export function returnLoan(pool, input) {
  const loanId = readWholeNumber(input?.loan_id, 'Loan ID')
  const returnDate = readDate(input, 'return_date')
  checkInput(returnDate <= getToday(), 'Return date cannot be in the future.')

  return transaction(pool, function (connection) {
    return selectOne(
      connection,
      'SELECT loan_date,return_date FROM loans WHERE loan_id=? FOR UPDATE',
      [loanId]
    )
      .then(function (loan) {
        checkInput(loan, 'Loan not found.')
        checkInput(loan.return_date === null, 'This loan has already been returned.')
        checkInput(returnDate >= loan.loan_date, 'Return date cannot be before the loan date.')
        return execute(connection, 'UPDATE loans SET return_date=? WHERE loan_id=?', [
          returnDate,
          loanId
        ])
      })
      .then(function () {
        return { loan_id: loanId }
      })
  })
}

export function recordPayment(pool, input) {
  const loanId = readWholeNumber(input?.loan_id, 'Loan ID')
  const paymentDate = readDate(input, 'payment_date')
  const amount = input.amount
  checkInput(paymentDate <= getToday(), 'Payment date cannot be in the future.')
  checkInput(
    typeof amount === 'number' && Number.isFinite(amount) && amount > 0 && amount <= 99999999.99,
    'Enter a positive payment amount.'
  )
  checkInput(
    Math.abs(amount * 100 - Math.round(amount * 100)) < 0.00001,
    'Use at most two decimal places.'
  )

  return transaction(pool, function (connection) {
    return selectOne(connection, 'SELECT loan_date FROM loans WHERE loan_id=? FOR UPDATE', [loanId])
      .then(function (loan) {
        checkInput(loan, 'Loan not found.')
        checkInput(paymentDate >= loan.loan_date, 'Payment date cannot be before the loan date.')
        return execute(
          connection,
          'INSERT INTO fine_payments (amount,loan_id,payment_date) VALUES (?,?,?)',
          [amount, loanId, paymentDate]
        )
      })
      .then(function (payment) {
        return { payment_id: payment.insertId }
      })
  })
}

// This connects the existing Electron button names to the functions above.
export function createLibraryDatabase(directory) {
  let pool
  let closed = false
  let savedConfig = ''
  const pools = []
  const pending = new Set()

  function call(operation, input) {
    const request = Promise.resolve().then(function () {
      checkInput(!closed, 'The database connection is closing.')
      const config = readDatabaseConfig(directory)
      const configText = JSON.stringify(config)
      // Retry can pick up corrected settings without restarting the app.
      if (!pool || savedConfig !== configText) {
        pool = createPool(config)
        pools.push(pool)
        savedConfig = configText
      }
      return operation(pool, input)
    })
    pending.add(request)
    return request.finally(function () {
      pending.delete(request)
    })
  }

  return {
    searchRecords: function (input) {
      return call(searchRecords, input)
    },
    testConnection: function () {
      return call(testConnection)
    },
    snapshot: function () {
      return call(getLibrary)
    },
    addBook: function (input) {
      return call(addBook, input)
    },
    updateBook: function (input) {
      return call(updateBook, input)
    },
    deleteBook: function (input) {
      return call(deleteBook, input)
    },
    addMember: function (input) {
      return call(addMember, input)
    },
    updateMember: function (input) {
      return call(updateMember, input)
    },
    deleteMember: function (input) {
      return call(deleteMember, input)
    },
    issueLoan: function (input) {
      return call(issueLoan, input)
    },
    returnLoan: function (input) {
      return call(returnLoan, input)
    },
    recordPayment: function (input) {
      return call(recordPayment, input)
    },
    close: function () {
      closed = true
      return Promise.allSettled([...pending]).then(function () {
        return Promise.all(
          pools.map(function (connectionPool) {
            return connectionPool.end()
          })
        )
      })
    }
  }
}

// Field checks shared by the button functions.
function checkInput(condition, message) {
  if (!condition) {
    const error = new Error(message)
    error.code = 'INPUT_ERROR'
    throw error
  }
}

function readWholeNumber(value, label, minimum = 1, maximum = 2147483647) {
  checkInput(Number.isInteger(value), label + ' must be a whole number.')
  checkInput(value >= minimum, label + ' must be at least ' + minimum + '.')
  checkInput(value <= maximum, label + ' must be at most ' + maximum + '.')
  return value
}

function readText(input, field, maximumLength, required = true) {
  checkInput(typeof input?.[field] === 'string', 'Invalid ' + field + '.')
  const value = input[field].trim()

  if (required) {
    checkInput(value.length > 0, field + ' is required.')
  }

  // Array.from counts characters correctly, including emoji.
  const characterCount = Array.from(value).length
  checkInput(
    characterCount <= maximumLength,
    field + ' must be at most ' + maximumLength + ' characters.'
  )
  checkInput(!value.includes('\0'), field + ' contains an invalid character.')
  return value
}

function readDate(input, field) {
  const value = readText(input, field, 10)
  const message = 'Invalid ' + field + '.'

  checkInput(/^\d{4}-\d{2}-\d{2}$/.test(value), message)
  checkInput(Number(value.slice(0, 4)) >= 1000, message)

  const parsedDate = new Date(value + 'T00:00:00Z')
  checkInput(!Number.isNaN(parsedDate.getTime()), message)
  // JavaScript turns February 30 into a March date. Reject that change.
  checkInput(parsedDate.toISOString().slice(0, 10) === value, message)
  return value
}

function getToday() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return year + '-' + month + '-' + day
}

export function publicDatabaseError(error) {
  if (error.message === 'CONFIG_REQUIRED')
    return 'Enter your MySQL password in database.local.json, then retry.'
  if (error.code === 'INPUT_ERROR') return error.message
  const messages = {
    ER_ACCESS_DENIED_ERROR: 'MySQL rejected the username or password. Check database.local.json.',
    ER_BAD_DB_ERROR: 'The configured MySQL database does not exist.',
    ER_NO_SUCH_TABLE: 'The database tables do not match the library schema.',
    ER_BAD_FIELD_ERROR: 'The database tables do not match the library schema.',
    ER_DUP_ENTRY: 'A record with these details already exists. Member emails must be unique.',
    ER_ROW_IS_REFERENCED_2: 'This record has loan history and cannot be deleted.',
    ER_NO_REFERENCED_ROW_2:
      'A selected book, member, or loan no longer exists. Refresh and try again.',
    ER_LOCK_DEADLOCK: 'Another transaction changed these records. Please try again.',
    ER_LOCK_WAIT_TIMEOUT: 'Another transaction changed these records. Please try again.'
  }
  return (
    messages[error.code] ||
    'The database request failed. Check MySQL and refresh before retrying a write.'
  )
}
