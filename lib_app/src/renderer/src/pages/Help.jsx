import { Link } from 'react-router-dom'
export default function Help() {
  return (
    <div role="main" className="space-y-4 p-6">
      <h1 className="text-xl font-bold">Help &amp; Support</h1>
      <div className="space-y-4 rounded-xl border bg-white p-6 text-sm">
        <p>
          <Link className="text-blue-600 underline" to="/books">
            Books
          </Link>
          : add or edit titles and total copies. Delete only records without loan history.
        </p>
        <p>
          <Link className="text-blue-600 underline" to="/members">
            Members
          </Link>
          : add members with a unique email address, update contact details, and search by name,
          phone, or ID.
        </p>
        <p>
          <Link className="text-blue-600 underline" to="/loans">
            Loans
          </Link>
          : select a member and one or more books. Open a loan to return all its copies or record a
          received fine payment.
        </p>
        <p>
          Search and filters apply immediately. Refresh reloads changes made in MySQL Workbench.
        </p>
        <p>
          Library settings are saved on this device. Loan duration and borrowing limits are used
          when creating a loan. Fine estimates use the current rate and grace period; payments are
          recorded manually.
        </p>
        <p>
          This is a local, single-operator MVP. Account authentication, email delivery, online
          renewals, staff permissions, and integrations are not enabled.
        </p>
      </div>
    </div>
  )
}
