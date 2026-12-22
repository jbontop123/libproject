import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'

import { useLibraryData, localDateKey } from '../data/libraryData'

const Graph = () => {
  const { loans } = useLibraryData()
  const data = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - 6 + index)
    const key = localDateKey(date)
    return {
      day: date.toLocaleDateString('en-GB', { weekday: 'short' }),
      borrowed: loans
        .filter((loan) => loan.loan_date === key)
        .reduce((sum, loan) => sum + loan.total_quantity, 0),
      returned: loans
        .filter((loan) => loan.return_date === key)
        .reduce((sum, loan) => sum + loan.total_quantity, 0)
    }
  })
  return (
    <section className="h-full min-w-0 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-6 text-sm font-semibold">Circulation Activity ? Last 7 Days</h2>

      <ResponsiveContainer width="100%" height={320}>
        <AreaChart data={data}>
          <CartesianGrid vertical={false} stroke="#E5E7EB" strokeDasharray="3 3" />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: '#6B7280' }}
          />
          <YAxis
            width={32}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: '#6B7280' }}
          />
          <Tooltip />
          <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11, paddingTop: 16 }} />
          <Area
            type="monotone"
            dataKey="borrowed"
            name="Books Borrowed"
            stroke="#2563EB"
            fill="#2563EB"
            fillOpacity={0.1}
            strokeWidth={2}
            dot={{ r: 3, fill: '#2563EB', stroke: '#FFFFFF' }}
          />

          <Area
            type="monotone"
            dataKey="returned"
            name="Books Returned"
            stroke="#10B981"
            fill="#10B981"
            fillOpacity={0.1}
            strokeWidth={2}
            dot={{ r: 3, fill: '#10B981', stroke: '#FFFFFF' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </section>
  )
}

export default Graph
