import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { formatCurrency } from '../../utils/helpers'

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="card !py-2 !px-3 text-xs space-y-1">
      <p className="text-text-secondary font-medium">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="font-mono" style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  )
}

export default function WeeklyTrend({ data }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} barGap={2}>
        <CartesianGrid strokeDasharray="3 3" stroke="#2a3038" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: '#9aa3b0', fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: '#9aa3b0', fontSize: 11 }} axisLine={false} tickLine={false} width={50} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
        <Bar dataKey="income" name="Income" fill="#7cbf8a" radius={[4, 4, 0, 0]} fillOpacity={0.85} />
        <Bar dataKey="expenses" name="Expenses" fill="#c9879a" radius={[4, 4, 0, 0]} fillOpacity={0.85} />
      </BarChart>
    </ResponsiveContainer>
  )
}
