import { useContext } from 'react'
import { SettingsContext } from '../settings/SettingsContext'

const inputClass =
  'w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-blue-500'

const Taill = () => {
  const { values, handleChange } = useContext(SettingsContext)
  return (
    <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-5">
      <h2 className="text-sm font-semibold">Circulation &amp; Borrowing Rules</h2>
      {/* Four fields form one row on wide screens. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="loanDuration" className="text-xs font-medium">
            Default Loan Duration
          </label>
          <select
            id="loanDuration"
            name="loanDuration"
            value={values.loanDuration}
            onChange={handleChange}
            className={inputClass}
          >
            {[7, 14, 21, 28, 30].map((days) => (
              <option key={days} value={days}>
                {days} Days
              </option>
            ))}
            {![7, 14, 21, 28, 30].includes(Number(values.loanDuration)) && (
              <option value={values.loanDuration}>{values.loanDuration} Days</option>
            )}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="maxBooks" className="text-xs font-medium">
            Maximum Books per Patron
          </label>
          <input
            id="maxBooks"
            name="maxBooks"
            type="number"
            min="1"
            max="100"
            step="1"
            required
            value={values.maxBooks}
            onChange={handleChange}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="dailyFine" className="text-xs font-medium">
            Daily Overdue Fine ($)
          </label>
          <input
            id="dailyFine"
            name="dailyFine"
            type="number"
            min="0"
            max="1000"
            step="0.01"
            required
            value={values.dailyFine}
            onChange={handleChange}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="gracePeriod" className="text-xs font-medium">
            Grace Period
          </label>
          <select
            id="gracePeriod"
            name="gracePeriod"
            value={values.gracePeriod}
            onChange={handleChange}
            className={inputClass}
          >
            {[0, 1, 2, 3, 5, 7].map((days) => (
              <option key={days} value={days}>
                {days} Days
              </option>
            ))}
            {![0, 1, 2, 3, 5, 7].includes(Number(values.gracePeriod)) && (
              <option value={values.gracePeriod}>{values.gracePeriod} Days</option>
            )}
          </select>
        </div>
      </div>
      {/* Native checkboxes styled as switches remain keyboard accessible. */}
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          ['allowRenewals', 'Allow loan renewals online'],
          ['overdueReminders', 'Send overdue email reminders']
        ].map(([name, label]) => (
          <label key={name} className="flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              role="switch"
              name={name}
              checked={values[name]}
              onChange={handleChange}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-5 w-9 shrink-0 rounded-full bg-gray-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-blue-600 peer-checked:after:translate-x-4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600"
            />
            {label}
          </label>
        ))}
      </div>
    </div>
  )
}

export default Taill
