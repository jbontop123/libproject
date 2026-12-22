import { User } from 'lucide-react'
import { useLibraryData } from '../data/libraryData'
const columns = 'grid grid-cols-[2fr_0.8fr_1.2fr_1fr] items-center gap-4 px-4'

const Members_mbody = () => {
  const { members } = useLibraryData()
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      {/* Name and email share a cell; the remaining columns match members. */}
      <header
        className={`${columns} border-b border-gray-200 bg-gray-50 py-3 text-xs font-semibold`}
      >
        <div>Member</div>
        <div>Member ID</div>
        <div>Phone Number</div>
        <div>City</div>
      </header>
      {members.length === 0 && (
        <p className="p-4 text-sm text-gray-500">No members in the database yet.</p>
      )}
      {members.map((item) => (
        <div
          key={item.member_id}
          className={`${columns} border-b border-gray-100 py-3 text-xs last:border-b-0`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-8 shrink-0 items-center justify-center rounded bg-slate-800 text-white">
              <User size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{item.name}</p>
              <p className="mt-0.5 break-words text-xs text-gray-500">{item.email}</p>
            </div>
          </div>
          <div>{item.member_id}</div>
          <div className="break-words">{item.phone_number || 'Not provided'}</div>
          <div>{item.city || 'Not provided'}</div>
        </div>
      ))}
    </div>
  )
}
export default Members_mbody
