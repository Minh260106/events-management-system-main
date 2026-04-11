'use client'
import { useMemo } from 'react'
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts'

interface RevenueChartProps {
    events: any[]
}

const COLORS = [
    '#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8',
    '#82CA9D', '#FFC658', '#FF7C7C', '#9B59B6', '#3498DB'
]

export default function RevenueChart({ events }: RevenueChartProps) {
    const chartData = useMemo(() => {
        if (!events || events.length === 0) return []

        // Group revenue by category
        const categoryRevenue: { [key: string]: number } = {}

        events.forEach((event: any) => {
            const category = event.category || 'Khác'
            const revenue = (event.ticketsSold || 0) * 50
            categoryRevenue[category] = (categoryRevenue[category] || 0) + revenue
        })

        // Convert to chart format
        return Object.entries(categoryRevenue).map(([category, revenue]) => ({
            name: category,
            value: revenue,
            formattedValue: `$${revenue.toLocaleString()}`
        }))
    }, [events])

    if (!chartData || chartData.length === 0) {
        return (
            <div className="text-center p-4">
                <p className="text-muted">Không có dữ liệu doanh thu để hiển thị</p>
            </div>
        )
    }

    // Custom label renderer to avoid overlapping
    const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, formattedValue }: any) => {
        const radius = innerRadius + (outerRadius - innerRadius) * 0.5
        const x = cx + radius * Math.cos(-midAngle * Math.PI / 180)
        const y = cy + radius * Math.sin(-midAngle * Math.PI / 180)

        return (
            <text
                x={x}
                y={y}
                fill="white"
                textAnchor={x > cx ? 'start' : 'end'}
                dominantBaseline="central"
                fontSize="12"
                fontWeight="bold"
            >
                {formattedValue}
            </text>
        )
    }

    return (
        <div className="w-100">
            <ResponsiveContainer width="100%" height={380}>
                <PieChart>
                    <Pie
                        data={chartData}
                        cx="50%"
                        cy="45%"
                        labelLine={false}
                        label={renderCustomLabel}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                    >
                        {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip
                        formatter={(value) => `$${(value as number).toLocaleString()}`}
                        contentStyle={{
                            backgroundColor: '#fff',
                            border: '1px solid #ccc',
                            borderRadius: '4px',
                            padding: '8px'
                        }}
                    />
                    <Legend
                        verticalAlign="bottom"
                        height={36}
                        wrapperStyle={{
                            paddingTop: '20px',
                            fontSize: '13px'
                        }}
                    />
                </PieChart>
            </ResponsiveContainer>
        </div>
    )
}
