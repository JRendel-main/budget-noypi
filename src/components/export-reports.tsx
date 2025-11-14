'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Download, FileText, FileSpreadsheet, Calendar, Filter } from 'lucide-react'

interface Transaction {
  id: string
  type: 'income' | 'expense'
  amount: number
  category: string
  description: string
  created_at: string
  is_recurring: boolean
  recurring_type?: string
}

interface ExportReportsProps {
  transactions: Transaction[]
  onClose: () => void
}

type ExportFormat = 'csv' | 'json' | 'pdf'
type DateRange = 'all' | 'month' | 'quarter' | 'year' | 'custom'

export default function ExportReports({ transactions, onClose }: ExportReportsProps) {
  const [exportFormat, setExportFormat] = useState<ExportFormat>('csv')
  const [dateRange, setDateRange] = useState<DateRange>('month')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  const [includeRecurring, setIncludeRecurring] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all')

  const categories = Array.from(new Set(transactions.map(t => t.category)))

  const getFilteredTransactions = () => {
    let filtered = transactions

    // Apply type filter
    if (typeFilter !== 'all') {
      filtered = filtered.filter(t => t.type === typeFilter)
    }

    // Apply category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(t => t.category === categoryFilter)
    }

    // Apply recurring filter
    if (!includeRecurring) {
      filtered = filtered.filter(t => !t.is_recurring)
    }

    // Apply date range filter
    const now = new Date()
    let startDate: Date

    switch (dateRange) {
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1)
        break
      case 'quarter':
        const quarterStart = Math.floor(now.getMonth() / 3) * 3
        startDate = new Date(now.getFullYear(), quarterStart, 1)
        break
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1)
        break
      case 'custom':
        if (customStartDate && customEndDate) {
          startDate = new Date(customStartDate)
          const endDate = new Date(customEndDate)
          endDate.setHours(23, 59, 59, 999) // End of day
          filtered = filtered.filter(t => {
            const transactionDate = new Date(t.created_at)
            return transactionDate >= startDate && transactionDate <= endDate
          })
          return filtered
        }
        return filtered
      default:
        return filtered
    }

    filtered = filtered.filter(t => new Date(t.created_at) >= startDate)
    return filtered
  }

  const exportToCSV = (data: Transaction[]) => {
    const headers = ['Date', 'Type', 'Category', 'Description', 'Amount', 'Recurring', 'Frequency']
    const csvContent = [
      headers.join(','),
      ...data.map(t => [
        new Date(t.created_at).toLocaleDateString(),
        t.type,
        `"${t.category}"`,
        `"${t.description}"`,
        t.amount.toFixed(2),
        t.is_recurring ? 'Yes' : 'No',
        t.recurring_type || ''
      ].join(','))
    ].join('\n')

    downloadFile(csvContent, 'transactions.csv', 'text/csv')
  }

  const exportToJSON = (data: Transaction[]) => {
    const jsonContent = JSON.stringify(data, null, 2)
    downloadFile(jsonContent, 'transactions.json', 'application/json')
  }

  const exportToPDF = (data: Transaction[]) => {
    // For PDF export, we'll create a simple HTML-based PDF
    const htmlContent = generatePDFHTML(data)
    const printWindow = window.open('', '_blank')
    if (printWindow) {
      printWindow.document.write(htmlContent)
      printWindow.document.close()
      printWindow.print()
    }
  }

  const generatePDFHTML = (data: Transaction[]) => {
    const totalIncome = data.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
    const totalExpenses = data.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
    const netAmount = totalIncome - totalExpenses

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Expense Report</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { display: flex; justify-content: space-around; margin: 20px 0; }
            .summary-item { text-align: center; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .income { color: green; }
            .expense { color: red; }
            .total { font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Expense Report</h1>
            <p>Generated on ${new Date().toLocaleDateString()}</p>
            <p>Period: ${dateRange === 'custom' ? `${customStartDate} to ${customEndDate}` : dateRange}</p>
          </div>

          <div class="summary">
            <div class="summary-item">
              <h3>Total Income</h3>
              <p class="income">$${totalIncome.toFixed(2)}</p>
            </div>
            <div class="summary-item">
              <h3>Total Expenses</h3>
              <p class="expense">$${totalExpenses.toFixed(2)}</p>
            </div>
            <div class="summary-item">
              <h3>Net Amount</h3>
              <p class="total ${netAmount >= 0 ? 'income' : 'expense'}">$${netAmount.toFixed(2)}</p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Category</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Recurring</th>
              </tr>
            </thead>
            <tbody>
              ${data.map(t => `
                <tr>
                  <td>${new Date(t.created_at).toLocaleDateString()}</td>
                  <td>${t.type}</td>
                  <td>${t.category}</td>
                  <td>${t.description}</td>
                  <td class="${t.type === 'income' ? 'income' : 'expense'}">
                    ${t.type === 'income' ? '+' : '-'}$${t.amount.toFixed(2)}
                  </td>
                  <td>${t.is_recurring ? 'Yes' : 'No'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `
  }

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleExport = () => {
    const filteredData = getFilteredTransactions()

    if (filteredData.length === 0) {
      alert('No transactions found for the selected criteria.')
      return
    }

    switch (exportFormat) {
      case 'csv':
        exportToCSV(filteredData)
        break
      case 'json':
        exportToJSON(filteredData)
        break
      case 'pdf':
        exportToPDF(filteredData)
        break
    }

    onClose()
  }

  const filteredCount = getFilteredTransactions().length

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Export Reports</h2>
          <p className="text-gray-600">Export your transaction data in various formats</p>
        </div>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export Format */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Download className="w-5 h-5 mr-2" />
              Export Format
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="csv"
                name="format"
                value="csv"
                checked={exportFormat === 'csv'}
                onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
              />
              <label htmlFor="csv" className="flex items-center">
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                CSV (Spreadsheet)
              </label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="json"
                name="format"
                value="json"
                checked={exportFormat === 'json'}
                onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
              />
              <label htmlFor="json" className="flex items-center">
                <FileText className="w-4 h-4 mr-2" />
                JSON (Data)
              </label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="pdf"
                name="format"
                value="pdf"
                checked={exportFormat === 'pdf'}
                onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
              />
              <label htmlFor="pdf" className="flex items-center">
                <FileText className="w-4 h-4 mr-2" />
                PDF (Print)
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Filter className="w-5 h-5 mr-2" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium mb-2">Date Range</label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as DateRange)}
                className="w-full border rounded-md px-3 py-2"
              >
                <option value="all">All Time</option>
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
                <option value="year">This Year</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>

            {dateRange === 'custom' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-sm font-medium mb-1">Start Date</label>
                  <Input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Date</label>
                  <Input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Type Filter */}
            <div>
              <label className="block text-sm font-medium mb-2">Transaction Type</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="w-full border rounded-md px-3 py-2"
              >
                <option value="all">All Types</option>
                <option value="income">Income Only</option>
                <option value="expense">Expenses Only</option>
              </select>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium mb-2">Category</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full border rounded-md px-3 py-2"
              >
                <option value="all">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Recurring Filter */}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="includeRecurring"
                checked={includeRecurring}
                onChange={(e) => setIncludeRecurring(e.target.checked)}
              />
              <label htmlFor="includeRecurring" className="text-sm">
                Include recurring transactions
              </label>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary and Export */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">
                {filteredCount} transaction{filteredCount !== 1 ? 's' : ''} will be exported
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Format: {exportFormat.toUpperCase()} • Range: {dateRange === 'custom' ? 'Custom' : dateRange}
              </p>
            </div>
            <Button
              onClick={handleExport}
              disabled={filteredCount === 0}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Export {exportFormat.toUpperCase()}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
