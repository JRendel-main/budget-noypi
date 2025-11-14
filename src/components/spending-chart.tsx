'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { BarChart3, TrendingUp, Calendar } from 'lucide-react'

interface Transaction {
  id: string
  type: 'income' | 'expense'
  amount: number
  category: string
  description: string
  created_at: string
}

interface SpendingChartProps {
  transactions: Transaction[]
}

type ChartView = 'monthly' | 'weekly' | 'categories'

export default function SpendingChart({ transactions }: SpendingChartProps) {
  const [chartView, setChartView] = useState<ChartView>('monthly')
  const [chartData, setChartData] = useState<any[]>([])

  useEffect(() => {
    generateChartData()
  }, [transactions, chartView])

  const generateChartData = () => {
    const expenses = transactions.filter(t => t.type === 'expense')

    if (chartView === 'monthly') {
      // Group by month
      const monthlyData: { [key: string]: number } = {}

      expenses.forEach(expense => {
        const date = new Date(expense.created_at)
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        monthlyData[monthKey] = (monthlyData[monthKey] || 0) + expense.amount
      })

      const data = Object.entries(monthlyData)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-6) // Last 6 months
        .map(([month, amount]) => ({
          label: new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          value: amount,
          percentage: 0
        }))

      // Calculate percentages for bar heights
      const maxValue = Math.max(...data.map(d => d.value))
      data.forEach(d => {
        d.percentage = maxValue > 0 ? (d.value / maxValue) * 100 : 0
      })

      setChartData(data)

    } else if (chartView === 'weekly') {
      // Group by week
      const weeklyData: { [key: string]: number } = {}

      expenses.forEach(expense => {
        const date = new Date(expense.created_at)
        const weekStart = new Date(date)
        weekStart.setDate(date.getDate() - date.getDay()) // Start of week (Sunday)
        const weekKey = weekStart.toISOString().split('T')[0]
        weeklyData[weekKey] = (weeklyData[weekKey] || 0) + expense.amount
      })

      const data = Object.entries(weeklyData)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-8) // Last 8 weeks
        .map(([week, amount]) => ({
          label: `Week of ${new Date(week).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
          value: amount,
          percentage: 0
        }))

      const maxValue = Math.max(...data.map(d => d.value))
      data.forEach(d => {
        d.percentage = maxValue > 0 ? (d.value / maxValue) * 100 : 0
      })

      setChartData(data)

    } else if (chartView === 'categories') {
      // Group by category
      const categoryData: { [key: string]: number } = {}

      expenses.forEach(expense => {
        categoryData[expense.category] = (categoryData[expense.category] || 0) + expense.amount
      })

      const data = Object.entries(categoryData)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 8) // Top 8 categories
        .map(([category, amount]) => ({
          label: category.length > 15 ? category.substring(0, 15) + '...' : category,
          value: amount,
          percentage: 0
        }))

      const maxValue = Math.max(...data.map(d => d.value))
      data.forEach(d => {
        d.percentage = maxValue > 0 ? (d.value / maxValue) * 100 : 0
      })

      setChartData(data)
    }
  }

  const totalValue = chartData.reduce((sum, item) => sum + item.value, 0)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <BarChart3 className="w-5 h-5 mr-2" />
            Spending Analytics
          </CardTitle>
          <div className="flex gap-1">
            <Button
              variant={chartView === 'monthly' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChartView('monthly')}
            >
              Monthly
            </Button>
            <Button
              variant={chartView === 'weekly' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChartView('weekly')}
            >
              Weekly
            </Button>
            <Button
              variant={chartView === 'categories' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChartView('categories')}
            >
              Categories
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p>No expense data available for visualization</p>
            <p className="text-sm">Add some expenses to see your spending trends</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Chart */}
            <div className="relative">
              <div className="flex items-end justify-between h-64 gap-2">
                {chartData.map((item, index) => (
                  <div key={index} className="flex-1 flex flex-col items-center">
                    <div className="w-full flex flex-col items-center mb-2">
                      <span className="text-xs font-medium text-gray-600 mb-1">
                        ${item.value.toFixed(0)}
                      </span>
                      <div
                        className="w-full bg-blue-500 rounded-t transition-all duration-300 hover:bg-blue-600"
                        style={{
                          height: `${Math.max(item.percentage, 2)}%`,
                          minHeight: '8px'
                        }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 text-center leading-tight max-w-full overflow-hidden">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div className="text-center">
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-lg font-semibold text-red-600">
                  ${totalValue.toFixed(2)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Average</p>
                <p className="text-lg font-semibold text-blue-600">
                  ${chartData.length > 0 ? (totalValue / chartData.length).toFixed(2) : '0.00'}
                </p>
              </div>
            </div>

            {/* Insights */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-start space-x-3">
                <TrendingUp className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-900 mb-1">Insights</h4>
                  <p className="text-sm text-blue-700">
                    {chartView === 'monthly' && (
                      <>Your spending has {chartData.length >= 2 && chartData[chartData.length - 1].value > chartData[chartData.length - 2].value ? 'increased' : 'decreased'} compared to last month.</>
                    )}
                    {chartView === 'weekly' && (
                      <>Weekly spending shows {chartData.some(d => d.value > (totalValue / chartData.length) * 1.5) ? 'high variability' : 'consistent patterns'}.</>
                    )}
                    {chartView === 'categories' && (
                      <>Your biggest expense category is {chartData[0]?.label} at ${chartData[0]?.value.toFixed(2)}.</>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
