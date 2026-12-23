import { Bell, User, CircleCheck, Settings, Clock, BookOpen, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'

const notifications = [
  {
    id: 1,
    icon: TriangleAlert,
    color: 'text-red-500 bg-red-100',
    title: 'Overdue Book Notice',
    description: 'The Midnight Library (Copy #2) borrowed by John Doe was due 2 days ago.',
    time: '10m ago',
    action: 'View Loan',
    unread: true
  },
  {
    id: 2,
    icon: Clock,
    color: 'text-yellow-600 bg-yellow-100',
    title: 'Loan Due Soon',
    description: '3 books are due for return within the next 48 hours.',
    time: '45m ago',
    action: 'View Details',
    unread: true
  },
  {
    id: 3,
    icon: User,
    color: 'text-blue-600 bg-blue-100',
    title: 'New Member Registration',
    description: 'Marcus Vance (MEM-2024-210) has completed registration.',
    time: '1h ago',
    action: 'View Profile',
    unread: true
  },
  {
    id: 4,
    icon: CircleCheck,
    color: 'text-green-600 bg-green-100',
    title: 'Book Returned Successfully',
    description: 'Atomic Habits returned by Emily Carter and checked back into Aisle 2.',
    time: '3h ago',
    action: 'View Return',
    unread: false
  },
  {
    id: 5,
    icon: BookOpen,
    color: 'text-blue-600 bg-blue-100',
    title: 'New Acquisitions Added',
    description: '5 new copies of Dune (Special Edition) added to the inventory.',
    time: 'Yesterday',
    action: 'View Books',
    unread: false
  },
  {
    id: 6,
    icon: Settings,
    color: 'text-gray-600 bg-gray-100',
    title: 'System Update Completed',
    description: 'BookShelf system updated to v2.4.1. Circulation reports generated.',
    time: 'Yesterday',
    action: 'View Release Notes',
    unread: false
  }
]
export default function Note() {
  return (
    <div>
      <header className="flex min-h-[72px] w-full flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-white px-6 py-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-500">System / Notification</p>
          <h1 className="text-xl font-bold">Notifications</h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/notification"
            aria-label="Notifications"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Bell size={20} aria-hidden="true" />
          </Link>
          <button
            type="button"
            aria-label="Profile"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <User size={20} aria-hidden="true" />
          </button>
        </div>
      </header>



         <div className='flex flex-wrap items-center justify-between px-10 mt-8 '>

          <div className='inline-flex items-center rounded-lg bg-gray-100 shadow-sm overflow-hidden'>
         <button type = 'button' className='hover:bg-white rounded-lg px-5 py-2 text-sm text-black/90'> All</button>
         <button type = 'button' className='hover:bg-white rounded-lg px-5 py-2 text-sm text-black/90'> Unread</button>
         <button type = 'button' className='hover:bg-white rounded-lg px-5 py-2 text-sm text-black/90'> Overdue Alerts</button>
          </div>

          <button type= 'button' className='flex flex-wrap items-center px-5 py-2 border border-none rounded-lg shadow-sm bg-gray-100 hover:bg-white/90'>
            Mark all as read
          </button>

         </div>

         <div className='flex flex-col overflow-hidden mx-10 mt-3 rounded-lg border border-gray-200 bg-white shadow-sm'>
        
          {notifications.map((item) => (
          
           <li key = {item.id}    className={`border-b border-gray-200 last:border-b-0` }>
            <div className='flex flex-row items-center gap-4 p-4'>
              <div className={`flex w-10 h-10 shrink-1 items-center justify-center rounded-full ${item.color}`}>
                <item.icon size = {19} />
              </div>

              <div className='flex flex-col gap-2 min-w-0'>
                <h1 className='text-sm font-semibold '> {item.title} </h1>
                <p className='text-sm text-gray-600'> {item.description} </p>
                <p className='text-xs text-gray-500'> {item.time} </p>
              </div>
                  <div className='flex ml-auto gap-2 shrink-0'>
                    <button type = 'button' className='px-3 py-2 hover:bg-gray-100 rounded-lg  text-sm text-black/90 border'>{item.action}</button>
                    <button type = 'button' className='px-3 py-2  hover:bg-gray-100 rounded-lg  text-sm text-black/90 border'>Dismiss</button>
                  </div>

            </div>
            </li>
          
          
          ))} 

         </div>
     

    </div>
  )
}
