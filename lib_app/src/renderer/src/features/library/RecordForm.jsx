import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  addBook,
  updateBook,
  addMember,
  updateMember,
  useLibraryData
} from '../../data/libraryData'

const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 focus:outline-2 focus:outline-blue-600'
const bookFields = [
  { name: 'book_title', label: 'Book Title', max: 100, required: true },
  { name: 'author', label: 'Author', max: 100, required: true },
  { name: 'category', label: 'Category', max: 50 },
  { name: 'total_copies', label: 'Total Copies', type: 'number', required: true }
]
const memberFields = [
  { name: 'name', label: 'Full Name', max: 50, required: true },
  { name: 'email', label: 'Email', type: 'email', max: 100, required: true },
  { name: 'phone_number', label: 'Phone Number', type: 'tel', max: 25 },
  { name: 'city', label: 'City', max: 25 }
]

function RecordForm() {
  const kind = useLocation().pathname.startsWith('/books') ? 'books' : 'members'
  const { id } = useParams()
  const data = useLibraryData()
  const navigate = useNavigate()
  const isBook = kind === 'books'
  const label = isBook ? 'Book' : 'Member'
  const idKey = isBook ? 'book_id' : 'member_id'
  const existing = id ? data[kind].find((item) => item[idKey] === Number(id)) : null
  const fields = isBook ? bookFields : memberFields
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      fields.map((field) => [
        field.name,
        existing?.[field.name] ?? (field.type === 'number' ? 1 : '')
      ])
    )
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const input = { ...values }
      if (isBook) input.total_copies = Number(values.total_copies)
      if (id) input[idKey] = Number(id)
      let saveRecord
      if (isBook) {
        saveRecord = id ? updateBook : addBook
      } else {
        saveRecord = id ? updateMember : addMember
      }
      const result = await saveRecord(input)
      navigate(`/${kind}`, {
        replace: true,
        state: {
          message: `${label} ${id ? 'updated' : 'added'} successfully.${result.refreshed ? '' : ' Refresh the list to see changes.'}`
        }
      })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div role="main" className="p-4 lg:p-6">
      <Link to={`/${kind}`} className="text-sm text-blue-600 hover:underline">
        Back to {kind}
      </Link>
      <div className="mx-auto mt-4 max-w-2xl rounded-xl border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold">
          {id ? 'Edit' : 'Add'} {label}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {id
            ? 'Update the saved record.'
            : 'Enter the details below. The ID is assigned by MySQL.'}
        </p>
        {id && !existing ? (
          <p role="alert" className="mt-4 text-red-700">
            This record no longer exists.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            {error && (
              <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
              {fields.map((field) => (
                <label key={field.name} className="flex flex-col gap-2 text-sm font-medium">
                  {field.label}
                  {field.required ? ' *' : ' (optional)'}
                  <input
                    name={field.name}
                    type={field.type || 'text'}
                    required={field.required}
                    maxLength={field.max}
                    min={field.type === 'number' ? 0 : undefined}
                    max={field.type === 'number' ? 2147483647 : undefined}
                    step={field.type === 'number' ? 1 : undefined}
                    value={values[field.name]}
                    onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
                    className={inputClass}
                  />
                </label>
              ))}
            </fieldset>
            <div className="flex gap-3 border-t border-gray-100 pt-4">
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {busy ? 'Saving...' : `Save ${label}`}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => navigate(`/${kind}`)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

export default function RecordFormRoute() {
  const location = useLocation()
  return <RecordForm key={location.pathname} />
}
