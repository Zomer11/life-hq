import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { formatCurrency } from '../../utils/helpers'

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0]
  return (
    <div className="card !py-2 !px-3 text-xs">
      <p className="font-medium" style={{ color: d.payload.color }}>{d.payload.name}</p>
      <p className="text-text-secondary font-mono">{formatCurrency(d.value)}</p>
    </div>
  )
}

export default function SpendingDonut({ data }) {
  if (!data.length) {
    return (
      <div className="flex items-center justify-center h-[200px] text-sm text-text-muted">
        No spending data yet
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={85}
          dataKey="total"
          stroke="none"
        >
          {data.map((entry) => (
            <Cell key={entry.id} fill={entry.color} fillOpacity={0.85} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
      </PieChart>
    </ResponsiveContainer>
  )
}
