import assert from 'node:assert/strict'
import mysql from 'mysql2/promise'
import { createLibraryDatabase, readDatabaseConfig } from '../src/main/database/library.mjs'

// Integration test: creates uniquely marked records, then deletes only those records.
const marker = `MVP-TEST-${Date.now()}`
const db = createLibraryDatabase(process.cwd())
const connection = await mysql.createConnection({
  ...readDatabaseConfig(process.cwd()),
  dateStrings: true
})
const today = new Date()
const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const tomorrow = new Date(today)
tomorrow.setDate(tomorrow.getDate() + 1)
const inputBook = {
  book_title: marker,
  author: "Temporary O'Brien 📚",
  category: 'Test',
  total_copies: 1
}
const inputMember = {
  name: marker,
  email: `${marker.toLowerCase()}@example.com`,
  phone_number: '',
  city: 'Test'
}
let memberId
const bookIds = []
const before = await db.snapshot()
try {
  await assert.rejects(() => db.addBook({ ...inputBook, total_copies: -1 }))
  await assert.rejects(() => db.addMember({ ...inputMember, email: 'invalid' }))
  await assert.rejects(() =>
    db.issueLoan({
      member_id: 1,
      loan_date: '2026-02-30',
      due_date: '2026-03-01',
      items: [{ book_id: 1, quantity: 1 }]
    })
  )
  const book = await db.addBook(inputBook)
  bookIds.push(book.book_id)
  assert.equal(
    (await db.snapshot()).books.find((row) => row.book_id === book.book_id).author,
    inputBook.author
  )
  const second = await db.addBook({ ...inputBook, book_title: marker + ' second', total_copies: 3 })
  bookIds.push(second.book_id)
  memberId = (await db.addMember(inputMember)).member_id
  await assert.rejects(
    () => db.addMember(inputMember),
    (error) => error.code === 'ER_DUP_ENTRY'
  )
  await db.updateMember({ ...inputMember, member_id: memberId, city: 'Updated' })
  await db.updateBook({ ...inputBook, book_id: book.book_id, author: 'Updated author' })
  const loanInput = {
    member_id: memberId,
    loan_date: dateKey(today),
    due_date: dateKey(tomorrow),
    max_books: 5,
    items: [{ book_id: book.book_id, quantity: 1 }]
  }
  // Two simultaneous requests cannot both borrow the only copy.
  const race = await Promise.allSettled([db.issueLoan(loanInput), db.issueLoan(loanInput)])
  assert.equal(race.filter((result) => result.status === 'fulfilled').length, 1)
  assert.equal(race.filter((result) => result.status === 'rejected').length, 1)
  const loanId = race.find((result) => result.status === 'fulfilled').value.loan_id
  await assert.rejects(
    () => db.updateBook({ ...inputBook, book_id: book.book_id, total_copies: 0 }),
    /copies are currently on loan/
  )
  await assert.rejects(
    () => db.deleteBook(book.book_id),
    (error) => error.code === 'ER_ROW_IS_REFERENCED_2'
  )
  await assert.rejects(
    () => db.deleteMember(memberId),
    (error) => error.code === 'ER_ROW_IS_REFERENCED_2'
  )
  const countBefore = (await db.snapshot()).loans.length
  await assert.rejects(
    () =>
      db.issueLoan({
        ...loanInput,
        items: [
          { book_id: second.book_id, quantity: 2 },
          { book_id: book.book_id, quantity: 1 }
        ]
      }),
    /available copies/
  )
  assert.equal((await db.snapshot()).loans.length, countBefore)
  await assert.rejects(
    () =>
      db.issueLoan({
        ...loanInput,
        max_books: 1,
        items: [{ book_id: second.book_id, quantity: 1 }]
      }),
    /borrowing limit/
  )
  await assert.rejects(
    () =>
      db.issueLoan({
        ...loanInput,
        items: [
          { book_id: second.book_id, quantity: 1 },
          { book_id: second.book_id, quantity: 1 }
        ]
      }),
    /only once/
  )
  await assert.rejects(() =>
    db.recordPayment({ loan_id: loanId, amount: -1, payment_date: dateKey(today) })
  )
  await db.recordPayment({ loan_id: loanId, amount: 0.5, payment_date: dateKey(today) })
  await db.returnLoan({ loan_id: loanId, return_date: dateKey(today) })
  await assert.rejects(
    () => db.returnLoan({ loan_id: loanId, return_date: dateKey(today) }),
    /already been returned/
  )
  const multi = await db.issueLoan({
    ...loanInput,
    items: [
      { book_id: book.book_id, quantity: 1 },
      { book_id: second.book_id, quantity: 2 }
    ]
  })
  const after = await db.snapshot()
  assert.equal(after.loans.find((loan) => loan.loan_id === multi.loan_id).total_quantity, 3)
  assert.equal(after.loanitems.filter((item) => item.loan_id === multi.loan_id).length, 2)
  assert.equal(after.members.find((member) => member.member_id === memberId).city, 'Updated')
  assert.equal(after.books.find((item) => item.book_id === book.book_id).author, 'Updated author')
  // SQL searches combine text, dropdowns and inclusive date bounds.
  assert.deepEqual(
    (
      await db.searchRecords({ kind: 'books', q: marker, filter: 'Test', status: 'unavailable' })
    ).map((row) => row.book_id),
    [book.book_id]
  )
  assert.deepEqual(
    (await db.searchRecords({ kind: 'books', q: marker, status: 'available' })).map(
      (row) => row.book_id
    ),
    [second.book_id]
  )
  assert.equal(
    (await db.searchRecords({ kind: 'books', q: "O'Brien", filter: 'Test' })).some(
      (row) => row.book_id === second.book_id
    ),
    true
  )
  assert.equal(
    (await db.searchRecords({ kind: 'members', q: marker.toLowerCase(), filter: 'Updated' }))[0]
      .member_id,
    memberId
  )
  assert.equal(
    (await db.searchRecords({ kind: 'members', q: marker, filter: 'missing city' })).length,
    0
  )
  assert.equal(
    (
      await db.searchRecords({
        kind: 'loans',
        q: marker,
        from: dateKey(tomorrow),
        to: dateKey(tomorrow)
      })
    ).length,
    2
  )
  assert.equal(
    (await db.searchRecords({ kind: 'loans', q: inputMember.email, status: 'Returned' }))[0]
      .loan_id,
    loanId
  )
  assert.equal(
    (await db.searchRecords({ kind: 'loans', q: marker, status: 'On loan' }))[0].loan_id,
    multi.loan_id
  )
  assert.equal((await db.searchRecords({ kind: 'loans', q: marker, status: 'Overdue' })).length, 0)
  assert.equal(
    (await db.searchRecords({ kind: 'loans', q: marker, from: dateKey(today), to: dateKey(today) }))
      .length,
    0
  )
  for (const kind of ['books', 'members', 'loans']) {
    assert.equal((await db.searchRecords({ kind, q: "' OR 1=1 --" })).length, 0)
  }
  await assert.rejects(() => db.searchRecords({ kind: 'books; DROP TABLE books' }))
  await assert.rejects(() => db.searchRecords({ kind: 'books', status: 'invalid' }))
  await assert.rejects(() => db.searchRecords({ kind: 'loans', from: '2026-02-30' }))
  await assert.rejects(() =>
    db.searchRecords({ kind: 'loans', from: dateKey(tomorrow), to: dateKey(today) })
  )

  // Wildcard characters typed by the user must be searched literally.
  await db.updateBook({
    ...inputBook,
    book_id: second.book_id,
    total_copies: 3,
    book_title: marker + ' 50%_!'
  })
  assert.equal(
    (await db.searchRecords({ kind: 'books', q: marker + ' 50%_!' }))[0].book_id,
    second.book_id
  )
  for (const character of ['%', '_', '!']) {
    const found = await db.searchRecords({ kind: 'books', q: character, filter: 'Test' })
    assert.ok(found.some((row) => row.book_id === second.book_id))
    assert.ok(!found.some((row) => row.book_id === book.book_id))
  }

  // Compare SQL aggregates with an independent calculation over the saved rows.
  const summary = after.summary
  assert.equal(summary.total_titles, after.books.length)
  assert.equal(
    summary.categories.reduce((sum, row) => sum + row.total_titles, 0),
    after.books.length
  )
  assert.equal(
    summary.categories.reduce((sum, row) => sum + row.total_copies, 0),
    after.books.reduce((sum, row) => sum + row.total_copies, 0)
  )
  assert.equal(
    summary.total_copies,
    after.books.reduce((sum, row) => sum + row.total_copies, 0)
  )
  assert.equal(summary.active_loans, after.loans.filter((row) => row.return_date === null).length)
  assert.equal(
    summary.overdue_loans,
    after.loans.filter((row) => row.return_date === null && row.due_date < dateKey(today)).length
  )
  const nextWeek = new Date(today)
  nextWeek.setDate(nextWeek.getDate() + 7)
  assert.equal(
    summary.due_soon,
    after.loans.filter(
      (row) =>
        row.return_date === null &&
        row.due_date >= dateKey(today) &&
        row.due_date < dateKey(nextWeek)
    ).length
  )
  const testCategory = summary.categories.find((row) => row.category === 'Test')
  const previousCategory = before.summary.categories.find((row) => row.category === 'Test')
  assert.equal(testCategory.total_titles, (previousCategory?.total_titles ?? 0) + 2)
  assert.equal(testCategory.total_copies, (previousCategory?.total_copies ?? 0) + 4)
  console.log(
    'PASS: parameterized SQL search, combined filters, date bounds, literal wildcards, invalid search input, and SQL aggregate summaries.'
  )
  // Successful DELETE uses library.mjs, on new unreferenced records only.
  const deletable = await db.addBook({ ...inputBook, book_title: marker + ' deletable' })
  bookIds.push(deletable.book_id)
  await db.deleteBook(deletable.book_id)
  bookIds.splice(bookIds.indexOf(deletable.book_id), 1)
  assert.ok(!(await db.snapshot()).books.some((row) => row.book_id === deletable.book_id))
  const disposableMember = await db.addMember({
    ...inputMember,
    email: 'delete-' + inputMember.email
  })
  try {
    await db.deleteMember(disposableMember.member_id)
    assert.ok(
      !(await db.snapshot()).members.some((row) => row.member_id === disposableMember.member_id)
    )
  } finally {
    // If an assertion fails, only remove the exact temporary member from this test.
    await connection.execute('DELETE FROM members WHERE member_id=? AND email=?', [
      disposableMember.member_id,
      'delete-' + inputMember.email
    ])
  }
  console.log(
    'PASS: book/member create-edit, duplicate email, validation, transactional multi-book loans, concurrent stock protection, borrowing limit, history protection, payments, return, duplicate return.'
  )
} finally {
  await cleanupAndVerify()
}

async function cleanupAndVerify() {
  await connection.beginTransaction()
  try {
    if (memberId) {
      const [[member]] = await connection.execute('SELECT email FROM members WHERE member_id=?', [
        memberId
      ])
      assert.equal(member.email, inputMember.email)
      await connection.execute(
        'DELETE fp FROM fine_payments fp JOIN loans l ON l.loan_id=fp.loan_id WHERE l.member_id=?',
        [memberId]
      )
      await connection.execute(
        'DELETE li FROM loanitems li JOIN loans l ON l.loan_id=li.loan_id WHERE l.member_id=?',
        [memberId]
      )
      await connection.execute('DELETE FROM loans WHERE member_id=?', [memberId])
      await connection.execute('DELETE FROM members WHERE member_id=?', [memberId])
    }
    for (const id of bookIds) {
      const [[book]] = await connection.execute('SELECT book_title FROM books WHERE book_id=?', [
        id
      ])
      assert.ok(book.book_title.startsWith(marker))
      await connection.execute('DELETE FROM books WHERE book_id=?', [id])
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    await connection.end()
  }
  const restored = await db.snapshot()
  await db.close()
  for (const key of Object.keys(before))
    assert.deepEqual(restored[key], before[key], `${key} changed beyond temporary test records`)
  console.log('PASS: temporary test records removed; original records unchanged.')
}
