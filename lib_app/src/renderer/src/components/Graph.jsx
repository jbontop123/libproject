import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'

import { useLibraryData } from '../data/libraryData'

const Graph = () => {
  const { summary } = useLibraryData()
  const data = summary.categories
  return (
    <section className="h-full min-w-0 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-6 text-sm font-semibold">Books by Category</h2>

      {data.length === 0 ? (
        <p className="flex h-80 items-center justify-center text-sm text-gray-500">
          No books in the catalogue yet.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="#E5E7EB" strokeDasharray="3 3" />
            <XAxis
              dataKey="category"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#6B7280' }}
              minTickGap={24}
            />
            <YAxis
              width={32}
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#6B7280' }}
            />
            <Tooltip />
            <Legend
              iconType="circle"
              iconSize={7}
              wrapperStyle={{ fontSize: 11, paddingTop: 16 }}
            />
            <Bar
              dataKey="total_copies"
              name="Books (copies)"
              fill="#2563EB"
              radius={[4, 4, 0, 0]}
              maxBarSize={56}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </section>
  )
}

export default Graph
