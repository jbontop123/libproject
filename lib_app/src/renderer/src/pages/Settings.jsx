import { useState } from 'react'
import Setb from '../components/Setting_t'
import Taill from '../components/Taill'
import { SettingsContext } from '../settings/SettingsContext'
import {
  defaults,
  loadSettings,
  saveSettings,
  validateSettings
} from '../settings/librarySettings.mjs'

const inputClass =
  'w-full min-w-0 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-blue-500'
const profileFields = [
  { name: 'libraryName', label: 'Library Name', type: 'text', autoComplete: 'organization' },
  { name: 'contactEmail', label: 'Contact Email', type: 'email', autoComplete: 'email' },
  { name: 'phoneNumber', label: 'Phone Number', type: 'tel', autoComplete: 'tel' },
  { name: 'operatingHours', label: 'Operating Hours', type: 'text', autoComplete: 'off' }
]

const Settings = () => {
  const [initial] = useState(() => {
    try {
      return { values: loadSettings(window.localStorage), message: '' }
    } catch {
      return {
        values: { ...defaults },
        message: 'Saved settings could not be loaded. Defaults are shown; save to replace them.'
      }
    }
  })
  const [values, setValues] = useState(initial.values)
  const [activeTab, setActiveTab] = useState('general')
  const [message, setMessage] = useState(initial.message)

  function handleChange(event) {
    const { name, type, checked, value } = event.target
    setValues((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }))
    setMessage('Unsaved changes.')
  }

  function handleSave(event) {
    event.preventDefault()
    const error = validateSettings(values)
    if (error) {
      setActiveTab('general')
      setMessage(error)
      return
    }
    try {
      setValues(saveSettings(window.localStorage, values))
      setMessage('Settings saved on this device.')
    } catch {
      setMessage(
        'Settings could not be saved. Your changes are still in the form; please try again.'
      )
    }
  }

  function handleReset() {
    setValues({ ...defaults })
    setMessage('Defaults restored in the form. Click Save Changes to keep them.')
  }

  return (
    <>
      <Setb />
      <SettingsContext.Provider value={{ values, handleChange }}>
        <div role="main">
          {/* General shows the complete form, matching the reference. */}
          <div
            aria-label="Settings categories"
            className="flex gap-5 overflow-x-auto border-b border-gray-200 bg-white px-4 lg:px-6"
          >
            {[
              ['general', 'General'],
              ['rules', 'Library Rules'],
              ['notifications', 'Notifications']
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={activeTab === id}
                onClick={() => setActiveTab(id)}
                className={`shrink-0 border-b-2 py-3 text-xs font-medium focus-visible:outline-2 focus-visible:outline-blue-600 ${activeTab === id ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600 hover:text-blue-600'}`}
              >
                {label}
              </button>
            ))}
            {/* These features do not exist yet; avoid presenting working permissions controls. */}
            <button
              type="button"
              disabled
              title="Not available yet"
              className="shrink-0 py-3 text-xs text-gray-400"
            >
              Staff &amp; Permissions
            </button>
            <button
              type="button"
              disabled
              title="Not available yet"
              className="shrink-0 py-3 text-xs text-gray-400"
            >
              Integrations
            </button>
          </div>

          <form onSubmit={handleSave} noValidate className="space-y-4 p-4 lg:p-6">
            {/* Library profile: two columns on larger screens. */}
            <div
              hidden={activeTab !== 'general'}
              className="rounded-lg border border-gray-200 bg-white p-5"
            >
              <h2 className="text-sm font-semibold">Library Profile</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {profileFields.map((field) => (
                  <div key={field.name} className="flex min-w-0 flex-col gap-2">
                    <label htmlFor={field.name} className="text-xs font-medium">
                      {field.label}
                    </label>
                    <input
                      id={field.name}
                      name={field.name}
                      type={field.type}
                      autoComplete={field.autoComplete}
                      value={values[field.name]}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Your borrowing-rules component is connected here. */}
            <div hidden={activeTab === 'notifications'}>
              <Taill />
            </div>

            {/* Preferences are saved locally; no emails are sent by this form. */}
            <div
              hidden={activeTab === 'rules'}
              className="rounded-lg border border-gray-200 bg-white p-5"
            >
              <h2 className="text-sm font-semibold">Notification Preferences</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {[
                  ['dueReminders', 'Send email 3 days before due date'],
                  ['immediateAlerts', 'Send immediate alert on overdue status'],
                  ['weeklyDigest', 'Weekly staff digest reports']
                ].map(([name, label]) => (
                  <label key={name} className="flex items-start gap-2 text-xs">
                    <input
                      type="checkbox"
                      name={name}
                      checked={values[name]}
                      onChange={handleChange}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-blue-600"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            {/* Save writes all categories together; reset stays editable until saved. */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-4">
              <p role="status" aria-live="polite" className="text-xs text-gray-600">
                {message}
              </p>
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-medium hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  Reset to Default
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </form>
        </div>
      </SettingsContext.Provider>
    </>
  )
}

export default Settings
