import Sidebar from './components/Side_b'
import { useEffect } from 'react'
import { refreshLibrary, useLibraryData } from './data/libraryData'
import TabBar from './components/Tab_b'
import Box from './components/Box'
import Graph from './components/Graph'
import Mpsection from './components/Mpsection'
import { Book } from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Books from './pages/Books'
import Members from './pages/Members'
import Loans from './pages/Loans'
import Settings from './pages/Settings'
import Signout from './pages/Signout'
import RecordForm from './features/library/RecordForm'
import LoanForm from './features/library/LoanForm'
import LoanDetails from './features/library/LoanDetails'
import Help from './pages/Help'
import Note from './pages/Note'
import Userprof from './pages/userprof'


function App() {
  const { loading, error, loaded } = useLibraryData()
  useEffect(() => {
    void refreshLibrary()
  }, [])
  return (
    <div className="min-h-screen bg-gray-50 md:flex">
      <div className="flex shrink-0 flex-col bg-white md:min-h-screen md:w-48">
        <div className="flex min-h-[72px] items-center gap-3 border-b border-gray-200 px-4 py-3 md:border-r">
          <h1 className="text-xl font-bold">BookShelf</h1>
          <Book size={24} className="shrink-0" aria-hidden="true" />
        </div>
        <Sidebar />
      </div>

      <div className="min-w-0 flex-1">
        {loading && (
          <p role="status" className="p-4 text-sm text-gray-600">
            Loading library from MySQL...
          </p>
        )}
        {error && (
          <div role="alert" className="border-b border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error} {loaded && 'Previously loaded data is shown.'}{' '}
            <button type="button" onClick={refreshLibrary} className="ml-2 underline">
              Retry connection
            </button>
          </div>
        )}
        {loaded && (
          <Routes>
            <Route
              path="/"
              element={
                <>
                  <TabBar />
                  <main id="dashboard" className="space-y-4 p-4 lg:p-6">
                    <Box />
                    <div className="grid min-w-0 grid-cols-1 gap-4 min-[880px]:grid-cols-[minmax(0,2fr)_minmax(250px,1fr)]">
                      <Graph />
                      <Mpsection />
                    </div>
                  </main>
                </>
              }
            />
            <Route path="/books" element={<Books key="books" />} />
            <Route path="/members" element={<Members key="members" />} />
            <Route path="/loans" element={<Loans key="loans" />} />
            <Route path="/books/new" element={<RecordForm />} />
            <Route path="/books/:id/edit" element={<RecordForm />} />
            <Route path="/members/new" element={<RecordForm />} />
            <Route path="/members/:id/edit" element={<RecordForm />} />
            <Route path="/loans/new" element={<LoanForm />} />
            <Route path="/loans/:id" element={<LoanDetails />} />
            <Route path="/help" element={<Help />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/signout" element={<Signout />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            <Route path="/notification" element={<Note />} />
            <Route path="/userprof" element={<Userprof/>} />
          </Routes>
        )}
      </div>
    </div>
  )
}

export default App
