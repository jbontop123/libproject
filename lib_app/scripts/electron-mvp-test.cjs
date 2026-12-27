// End-to-end verification against uniquely marked temporary records only.
const { app } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
// Electron is launched from this script, so use the real app root for native resources.
app.setAppPath(path.join(__dirname, '..'))
const config = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../database.local.json'), 'utf8').replace(/^\uFEFF/, '')
)
for (const [env, key] of [
  ['DB_HOST', 'host'],
  ['DB_PORT', 'port'],
  ['DB_USER', 'user'],
  ['DB_PASSWORD', 'password'],
  ['DB_NAME', 'database']
])
  process.env[env] = String(config[key])
const marker = `UI-TEST-${Date.now()}`
let web
let started = false
let bookId, memberId, loanId, extraId
let finished = false
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const run = (code) => web.executeJavaScript(code)
async function waitFor(code, label) {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (await run(`Boolean(${code})`)) return
    await delay(100)
  }
  throw new Error('Timed out: ' + label)
}
async function go(route, heading) {
  await run(`location.hash=${JSON.stringify(route)}`)
  await waitFor(
    `Array.from(document.querySelectorAll('h1')).some(e=>e.textContent===${JSON.stringify(heading)})`,
    route
  )
}
async function set(selector, value) {
  await run(
    `(() => {const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw new Error('Missing input');const proto=e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,${JSON.stringify(String(value))});e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));})()`
  )
  await delay(80)
}
async function click(text) {
  await run(
    `(() => {const e=Array.from(document.querySelectorAll('button,a')).find(e=>e.textContent.trim()===${JSON.stringify(text)});if(!e)throw new Error('Missing action');e.click();})()`
  )
  await delay(80)
}
async function data() {
  return run(`window.api.library.load().then(r=>{if(!r.ok)throw new Error(r.error);return r.data})`)
}
async function cleanup() {
  const mysql = require('mysql2/promise')
  const connection = await mysql.createConnection(config)
  try {
    await connection.beginTransaction()
    if (memberId) {
      const [[member]] = await connection.execute('SELECT email FROM members WHERE member_id=?', [
        memberId
      ])
      if (!member || member.email !== marker.toLowerCase() + '@example.com')
        throw new Error('Test cleanup identity mismatch')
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
    for (const id of [bookId, extraId].filter(Boolean)) {
      const [rows] = await connection.execute('SELECT book_title FROM books WHERE book_id=?', [id])
      if (rows.length) {
        if (!rows[0].book_title.startsWith(marker)) throw new Error('Test book identity mismatch')
        await connection.execute('DELETE FROM books WHERE book_id=?', [id])
      }
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    await connection.end()
  }
}
app.on('browser-window-created', (_, window) => {
  window.on('show', () => window.hide())
  window.webContents.once('did-finish-load', async () => {
    if (started) return
    started = true
    web = window.webContents
    let exitCode = 0
    try {
      await waitFor(
        `document.querySelector('a[href="#/books"]') && !document.body.innerText.includes('Loading library from MySQL')`,
        'initial load'
      )
      await go('/books', 'Books')
      await click('Add Book')
      await waitFor(`document.querySelector('input[name="book_title"]')`, 'book form')
      await set('[name="book_title"]', marker)
      await set('[name="author"]', 'UI test author')
      await set('[name="category"]', 'UI Test')
      await set('[name="total_copies"]', 2)
      await click('Save Book')
      await waitFor(
        `location.hash==='#/books' && document.body.innerText.includes('Book added successfully')`,
        'book save'
      )
      bookId = (await data()).books.find((row) => row.book_title === marker)?.book_id
      if (!bookId) throw new Error('Book was not saved')
      await set('input[aria-label="Search books"]', marker)
      await waitFor(`document.body.innerText.includes('1 matching books')`, 'search match')
      await set('select[aria-label="Category"]', 'UI Test')
      await set('select[aria-label="Status"]', 'unavailable')
      await waitFor(
        `document.body.innerText.includes('No records match your filters.')`,
        'SQL unavailable filter'
      )
      await set('select[aria-label="Status"]', 'available')
      await waitFor(`document.body.innerText.includes('1 matching books')`, 'SQL combined filters')
      await set('input[aria-label="Search books"]', marker + ' not-found')
      await waitFor(
        `document.body.innerText.includes('No records match your filters.')`,
        'search empty'
      )
      await go('/books/' + bookId + '/edit', 'Edit Book')
      await set('[name="author"]', 'Edited UI author')
      await click('Save Book')
      await waitFor(
        `location.hash==='#/books' && document.body.innerText.includes('Book updated successfully')`,
        'book edit'
      )
      await go('/members', 'Members')
      await click('Add Member')
      await waitFor(`document.querySelector('input[name="email"]')`, 'member form')
      await set('[name="name"]', marker)
      await set('[name="email"]', marker.toLowerCase() + '@example.com')
      await set('[name="phone_number"]', '1234567')
      await set('[name="city"]', 'UI City')
      await click('Save Member')
      await waitFor(
        `location.hash==='#/members' && document.body.innerText.includes('Member added successfully')`,
        'member save'
      )
      memberId = (await data()).members.find(
        (row) => row.email === marker.toLowerCase() + '@example.com'
      )?.member_id
      if (!memberId) throw new Error('Member was not saved')
      await set('input[aria-label="Search members"]', marker)
      await set('select[aria-label="City"]', 'UI City')
      await waitFor(
        `document.body.innerText.includes('1 matching members')`,
        'SQL member city search'
      )
      await go('/members/' + memberId + '/edit', 'Edit Member')
      await set('[name="city"]', 'Edited City')
      await click('Save Member')
      await waitFor(
        `location.hash==='#/members' && document.body.innerText.includes('Member updated successfully')`,
        'member edit'
      )
      await go('/loans', 'Loans & Circulation')
      await click('Issue Loan')
      await waitFor(`document.querySelector('select[name="member_id"]')`, 'loan form')
      await set('[name="member_id"]', memberId)
      await set('[name="book_1"]', bookId)
      await click('Issue Loan')
      await waitFor(
        `Array.from(document.querySelectorAll('h1')).some(e=>e.textContent.startsWith('Loan #'))`,
        'loan save'
      )
      loanId = (await data()).loans.find((row) => row.member_id === memberId)?.loan_id
      if (!loanId) throw new Error('Loan was not saved')
      await click('Return Loan')
      await click('Confirm Return')
      await waitFor(
        `document.body.innerText.includes('Loan returned. Copies are available again.')`,
        'return'
      )
      await set('[name="amount"]', '1.25')
      await click('Record Payment')
      await waitFor(`document.body.innerText.includes('Payment recorded.')`, 'payment')
      const current = await data()
      if (!current.loans.find((row) => row.loan_id === loanId).return_date)
        throw new Error('Return not saved')
      if (
        !current.fine_payments.some((row) => row.loan_id === loanId && Number(row.amount) === 1.25)
      )
        throw new Error('Payment not saved')
      if (current.books.find((row) => row.book_id === bookId).author !== 'Edited UI author')
        throw new Error('Book edit not saved')
      if (current.members.find((row) => row.member_id === memberId).city !== 'Edited City')
        throw new Error('Member edit not saved')
      await go('/loans', 'Loans & Circulation')
      await set('input[aria-label="Search loans"]', marker)
      await set('select[aria-label="Status"]', 'Returned')
      await waitFor(
        `document.body.innerText.includes('1 matching loans')`,
        'SQL returned-loan search'
      )
      await set('select[aria-label="Status"]', 'On loan')
      await waitFor(
        `document.body.innerText.includes('No records match your filters.')`,
        'SQL loan status filter'
      )
      await go('/', 'Dashboard')
      for (const [label, expected] of [
        ['Total Books', current.summary.total_copies],
        ['Active Loans', current.summary.active_loans],
        ['Overdue Loans', current.summary.overdue_loans]
      ]) {
        const displayed = await run(
          `Array.from(document.querySelectorAll('h2')).find(e => e.textContent === ${JSON.stringify(label)})?.parentElement.parentElement.querySelector('p')?.textContent`
        )
        if (Number(displayed) !== expected) throw new Error('SQL dashboard mismatch: ' + label)
      }
      const extra = await run(
        `window.api.library.addBook({book_title:${JSON.stringify(marker + ' delete')},author:'UI test',category:'UI Test',total_copies:1})`
      )
      if (!extra.ok) throw new Error(extra.error)
      extraId = extra.data.book_id
      await go('/books', 'Books')
      await click('Refresh')
      await set('input[aria-label="Search books"]', marker + ' delete')
      await waitFor(`document.body.innerText.includes('1 matching books')`, 'delete filter')
      await click('Delete')
      await click('Confirm Delete')
      await waitFor(`document.body.innerText.includes('Record deleted.')`, 'delete')
      if ((await data()).books.some((row) => row.book_id === extraId))
        throw new Error('Delete not saved')
      console.log(
        'PASS Electron UI: CRUD, SQL search and combined filters, empty results, loan return/payment, SQL dashboard totals, and confirmed delete through IPC to MySQL.'
      )
    } catch (error) {
      console.error('UI test failed:', error.message)
      exitCode = 1
      // Recover IDs if a write succeeded just before a route assertion failed.
      try {
        const current = await data()
        bookId ||= current.books.find((row) => row.book_title === marker)?.book_id
        memberId ||= current.members.find(
          (row) => row.email === marker.toLowerCase() + '@example.com'
        )?.member_id
      } catch {
        /* original error retained */
      }
    } finally {
      try {
        await cleanup()
        console.log('Temporary UI test records removed.')
      } catch (error) {
        console.error('Cleanup failed:', error.message)
        exitCode = 1
      }
      finished = true
      app.exit(exitCode)
    }
  })
})
setTimeout(() => {
  if (!finished) {
    console.error('UI verification exceeded 90 seconds.')
    app.exit(1)
  }
}, 90000)
require('../out/main/index.js')
