'use client'

import React, { useState, useEffect } from 'react'
import { createClientComponentClient } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, TrendingUp, TrendingDown, DollarSign, Calendar, Filter, Target, BarChart3, Download, Wallet, LogOut, PiggyBank, Coins, Receipt, Edit, Trash2 } from 'lucide-react'
import AddTransactionForm from '@/components/add-transaction-form'
import BudgetManager from '@/components/budget-manager'
import SpendingChart from '@/components/spending-chart'
import RecurringExpenses from '@/components/recurring-expenses'
import ExportReports from '@/components/export-reports'
import SavingsGoals from '@/components/savings-goals'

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

interface ExpenseStats {
  totalIncome: number
  totalExpenses: number
  balance: number
  monthlyExpenses: number
  topCategories: { category: string; amount: number }[]
}

type ViewType = 'dashboard' | 'budgets' | 'analytics' | 'recurring' | 'goals'

export default function Dashboard() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [stats, setStats] = useState<ExpenseStats>({
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    monthlyExpenses: 0,
    topCategories: []
  })
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [showExportForm, setShowExportForm] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [dateRange, setDateRange] = useState<'all' | 'thisMonth' | 'lastMonth' | 'thisYear'>('all')
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')

  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchTransactions()
  }, [])

  const fetchTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      setTransactions(data || [])
      calculateStats(data || [])
    } catch (error) {
      console.error('Error fetching transactions:', error)
    } finally {
      setLoading(false)
    }
  }

  const calculateStats = (transactions: Transaction[]) => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    const monthlyTransactions = transactions.filter(t => {
      const date = new Date(t.created_at)
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear
    })

    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)

    const totalExpenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)

    const monthlyExpenses = monthlyTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)

    // Calculate top categories
    const categoryTotals = transactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount
        return acc
      }, {} as Record<string, number>)

    const topCategories = Object.entries(categoryTotals)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([category, amount]) => ({ category, amount }))

    setStats({
      totalIncome,
      totalExpenses,
      balance: totalIncome - totalExpenses,
      monthlyExpenses,
      topCategories
    })
  }

  const getFilteredTransactions = () => {
    let filtered = transactions

    // Apply type filter
    if (filter !== 'all') {
      filtered = filtered.filter(transaction => transaction.type === filter)
    }

    // Apply category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(transaction => transaction.category === selectedCategory)
    }

    // Apply date range filter
    if (dateRange !== 'all') {
      const now = new Date()
      const currentMonth = now.getMonth()
      const currentYear = now.getFullYear()

      filtered = filtered.filter(transaction => {
        const transactionDate = new Date(transaction.created_at)
        const transactionMonth = transactionDate.getMonth()
        const transactionYear = transactionDate.getFullYear()

        switch (dateRange) {
          case 'thisMonth':
            return transactionMonth === currentMonth && transactionYear === currentYear
          case 'lastMonth':
            const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1
            const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear
            return transactionMonth === lastMonth && transactionYear === lastMonthYear
          case 'thisYear':
            return transactionYear === currentYear
          default:
            return true
        }
      })
    }

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter(transaction =>
        transaction.description.toLowerCase().includes(searchLower) ||
        transaction.category.toLowerCase().includes(searchLower)
      )
    }

    return filtered
  }

  const filteredTransactions = getFilteredTransactions()

  const categories = Array.from(new Set(transactions.map(t => t.category)))

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut()
      window.location.href = '/'
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  const handleEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction)
    setShowAddForm(true)
  }

  const handleDeleteTransaction = async (transactionId: string) => {
    if (!confirm('Sigurado ka bang gusto mong tanggalin ang transaction na ito?')) return

    try {
      const { error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', transactionId)

      if (error) throw error

      await fetchTransactions()
    } catch (error) {
      console.error('Error deleting transaction:', error)
      alert('Hindi nagtagumpay ang pagtanggal ng transaction. Subukang muli.')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading your data</h2>
          <p className="text-gray-600">Please wait while we fetch your financial information...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border p-6 relative">
          {/* Sign Out Button */}
          <div className="absolute top-4 right-4">
            <Button
              onClick={handleSignOut}
              variant="ghost"
              size="sm"
              className="text-gray-600 hover:text-gray-900"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>

          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                🇵🇭 BudgetNoypi
              </h1>
              <p className="text-gray-600 mt-1">Personal Finance Management para sa Pinoy</p>
            </div>
            {currentView === 'dashboard' && (
              <div className="flex gap-3">
                <Button
                  onClick={() => setShowExportForm(true)}
                  variant="outline"
                  size="sm"
                >
                  <Download className="w-4 h-4 mr-2" />
                  I-export
                </Button>
                <Button
                  onClick={() => setShowAddForm(true)}
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Mag-add ng Transaction
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <div className="bg-white rounded-lg shadow-sm border p-1">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-1">
            <Button
              variant={currentView === 'dashboard' ? 'default' : 'ghost'}
              onClick={() => setCurrentView('dashboard')}
              className="justify-start"
              size="sm"
            >
              <Wallet className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <Button
              variant={currentView === 'budgets' ? 'default' : 'ghost'}
              onClick={() => setCurrentView('budgets')}
              className="justify-start"
              size="sm"
            >
              <Target className="w-4 h-4 mr-2" />
              Budgets
            </Button>
            <Button
              variant={currentView === 'goals' ? 'default' : 'ghost'}
              onClick={() => setCurrentView('goals')}
              className="justify-start"
              size="sm"
            >
              <PiggyBank className="w-4 h-4 mr-2" />
              Goals
            </Button>
            <Button
              variant={currentView === 'analytics' ? 'default' : 'ghost'}
              onClick={() => setCurrentView('analytics')}
              className="justify-start"
              size="sm"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Analytics
            </Button>
            <Button
              variant={currentView === 'recurring' ? 'default' : 'ghost'}
              onClick={() => setCurrentView('recurring')}
              className="justify-start"
              size="sm"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Recurring
            </Button>
          </div>
        </div>

        {/* Render different views based on currentView */}
        {currentView === 'dashboard' && (
          <>
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
                  <Wallet className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    ₱{stats.balance.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Kita minus gastos
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Monthly Expenses</CardTitle>
                  <TrendingDown className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    ₱{stats.monthlyExpenses.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Gastos ngayong buwan
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Income</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">
                    ₱{stats.totalIncome.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Lahat ng kita mo
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                  <Receipt className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">
                    ₱{stats.totalExpenses.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Lahat ng gastos mo
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Top Categories & Insights */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Categories */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Spending Categories</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats.topCategories.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>Wala pang gastos na naka-record</p>
                        <p className="text-sm">Mag-add ng transactions para makita ang spending patterns mo</p>
                      </div>
                    ) : (
                      stats.topCategories.map((cat, index) => (
                        <div key={cat.category} className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                              {index + 1}
                            </div>
                            <div>
                              <p className="font-medium">{cat.category}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-red-600">₱{cat.amount.toFixed(2)}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Financial Insights */}
              <Card>
                <CardHeader>
                  <CardTitle>💡 Financial Insights</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats.balance < 0 ? (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                        <h4 className="font-semibold text-red-800 mb-2">⚠️ Overspending Alert</h4>
                        <p className="text-sm text-red-700">
                          Ang gastos mo ay mas mataas kaysa sa kita mo. Subukang bawasan ang unnecessary expenses.
                        </p>
                      </div>
                    ) : stats.balance > stats.totalIncome * 0.5 ? (
                      <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                        <h4 className="font-semibold text-green-800 mb-2">🎉 Great Job!</h4>
                        <p className="text-sm text-green-700">
                          Maganda ang financial health mo! Patuloy na mag-ipon at mag-budget ng pera.
                        </p>
                      </div>
                    ) : (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <h4 className="font-semibold text-blue-800 mb-2">📈 Room for Improvement</h4>
                        <p className="text-sm text-blue-700">
                          Okay naman ang situation mo. Subukang dagdagan ang savings at bawasan ang gastos.
                        </p>
                      </div>
                    )}

                    {stats.monthlyExpenses > 0 && (
                      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <h4 className="font-semibold text-yellow-800 mb-2">💰 Monthly Spending</h4>
                        <p className="text-sm text-yellow-700">
                          Average daily gastos mo: ₱{(stats.monthlyExpenses / 30).toFixed(0)} per day
                        </p>
                      </div>
                    )}

                    {stats.topCategories.length > 0 && (
                      <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                        <h4 className="font-semibold text-purple-800 mb-2">🎯 Focus Area</h4>
                        <p className="text-sm text-purple-700">
                          Pinaka-maraming gastos mo sa <strong>{stats.topCategories[0]?.category}</strong>.
                          Consider reviewing this category.
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Search and Filters */}
            <Card>
              <CardHeader>
                <CardTitle>Search & Filter Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Search */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">Search Transactions</label>
                    <Input
                      type="text"
                      placeholder="Hanapin ang description o category..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full"
                    />
                  </div>

                  {/* Filters Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Uri ng Transaction</label>
                      <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value as any)}
                        className="w-full border rounded-md px-3 py-2"
                      >
                        <option value="all">Lahat ng Uri</option>
                        <option value="income">Kita Lang</option>
                        <option value="expense">Gastos Lang</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Kategorya</label>
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="w-full border rounded-md px-3 py-2"
                      >
                        <option value="all">Lahat ng Kategorya</option>
                        {categories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Date Range</label>
                      <select
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value as any)}
                        className="w-full border rounded-md px-3 py-2"
                      >
                        <option value="all">Lahat ng Dates</option>
                        <option value="thisMonth">Ngayong Buwan</option>
                        <option value="lastMonth">Nakaraang Buwan</option>
                        <option value="thisYear">Ngayong Taon</option>
                      </select>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredTransactions.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground mb-4">Walang transactions na nakita</p>
                      <Button onClick={() => setShowAddForm(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        Mag-add ng Unang Transaction Mo
                      </Button>
                    </div>
                  ) : (
                    filteredTransactions.slice(0, 10).map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg group hover:shadow-md transition-shadow">
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            transaction.type === 'income' ? 'bg-green-100' : 'bg-red-100'
                          }`}>
                            {transaction.type === 'income' ? (
                              <TrendingUp className="w-5 h-5 text-green-600" />
                            ) : (
                              <TrendingDown className="w-5 h-5 text-red-600" />
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">{transaction.description}</p>
                            <p className="text-sm text-muted-foreground flex items-center">
                              {transaction.category}
                              {transaction.is_recurring && (
                                <span className="ml-2 bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs">
                                  Recurring
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <div className="text-right">
                            <p className={`font-semibold ${
                              transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {transaction.type === 'income' ? '+' : '-'}₱{transaction.amount.toFixed(2)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(transaction.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditTransaction(transaction)}
                              className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteTransaction(transaction.id)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {currentView === 'budgets' && (
          <BudgetManager onClose={() => setCurrentView('dashboard')} />
        )}

        {currentView === 'analytics' && (
          <SpendingChart transactions={transactions} />
        )}

        {currentView === 'goals' && (
          <SavingsGoals onClose={() => setCurrentView('dashboard')} />
        )}

        {currentView === 'recurring' && (
          <RecurringExpenses onClose={() => setCurrentView('dashboard')} />
        )}
      </div>

      {/* Add Transaction Form */}
      {showAddForm && (
        <AddTransactionForm
          onClose={() => {
            setShowAddForm(false)
            setEditingTransaction(null)
          }}
          onSuccess={() => {
            fetchTransactions()
            setShowAddForm(false)
            setEditingTransaction(null)
          }}
          editingTransaction={editingTransaction}
        />
      )}

      {/* Export Reports Form */}
      {showExportForm && (
        <ExportReports
          transactions={transactions}
          onClose={() => setShowExportForm(false)}
        />
      )}
    </div>
  )
}
