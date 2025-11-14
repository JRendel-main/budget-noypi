'use client'

import React, { useState, useEffect } from 'react'
import { createClientComponentClient } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Calendar, AlertTriangle, CheckCircle, X, Edit } from 'lucide-react'

interface RecurringTransaction {
  id: string
  type: 'income' | 'expense'
  amount: number
  category: string
  description: string
  is_recurring: boolean
  recurring_type: 'weekly' | 'monthly' | 'semi-monthly'
  created_at: string
  next_due?: string
  status?: 'upcoming' | 'due' | 'overdue'
}

interface RecurringExpensesProps {
  onClose: () => void
}

const RECURRING_CATEGORIES = [
  'Rent/Mortgage',
  'Utilities',
  'Internet/Phone',
  'Insurance',
  'Subscriptions',
  'Loan Payments',
  'Gym Membership',
  'Salary',
  'Investment Income',
  'Other'
]

export default function RecurringExpenses({ onClose }: RecurringExpensesProps) {
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<RecurringTransaction | null>(null)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    type: 'expense' as 'income' | 'expense',
    amount: '',
    category: '',
    description: '',
    recurring_type: 'monthly' as 'weekly' | 'monthly' | 'semi-monthly'
  })

  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchRecurringTransactions()
  }, [])

  const fetchRecurringTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('is_recurring', true)
        .order('created_at', { ascending: false })

      if (error) throw error

      const transactionsWithStatus = (data || []).map(transaction => ({
        ...transaction,
        next_due: calculateNextDueDate(transaction),
        status: getTransactionStatus(transaction)
      }))

      setRecurringTransactions(transactionsWithStatus)
    } catch (error) {
      console.error('Error fetching recurring transactions:', error)
      setRecurringTransactions([])
    } finally {
      setLoading(false)
    }
  }

  const calculateNextDueDate = (transaction: RecurringTransaction): string => {
    const createdDate = new Date(transaction.created_at)
    const now = new Date()

    let nextDate = new Date(createdDate)

    switch (transaction.recurring_type) {
      case 'weekly':
        while (nextDate <= now) {
          nextDate.setDate(nextDate.getDate() + 7)
        }
        break
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1)
        while (nextDate <= now) {
          nextDate.setMonth(nextDate.getMonth() + 1)
        }
        break
      case 'semi-monthly':
        nextDate.setDate(nextDate.getDate() + 15)
        while (nextDate <= now) {
          nextDate.setDate(nextDate.getDate() + 15)
        }
        break
    }

    return nextDate.toISOString()
  }

  const getTransactionStatus = (transaction: RecurringTransaction): 'upcoming' | 'due' | 'overdue' => {
    const nextDue = new Date(calculateNextDueDate(transaction))
    const now = new Date()
    const daysDiff = Math.floor((nextDue.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

    if (daysDiff < 0) return 'overdue'
    if (daysDiff <= 3) return 'due'
    return 'upcoming'
  }

  const handleAddRecurring = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.amount || !formData.category || !formData.description) {
      alert('Please fill in all required fields')
      return
    }

    const amount = parseFloat(formData.amount)
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount')
      return
    }

    setLoading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        alert('Pakiusap mag-sign in muna')
        return
      }

      const { error } = await supabase.from('transactions').insert({
        user_id: user.id,
        type: formData.type,
        amount,
        category: formData.category,
        description: formData.description,
        is_recurring: true,
        recurring_type: formData.recurring_type
      })

      if (error) throw error

      await fetchRecurringTransactions()
      setFormData({ type: 'expense', amount: '', category: '', description: '', recurring_type: 'monthly' })
      setShowAddForm(false)
      setEditingTransaction(null)
    } catch (error) {
      console.error('Error adding recurring transaction:', error)
      alert('Failed to add recurring transaction. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsPaid = async (transaction: RecurringTransaction) => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        alert('Pakiusap mag-sign in muna')
        return
      }

      // Create a new transaction entry for this payment
      const { error } = await supabase.from('transactions').insert({
        user_id: user.id,
        type: transaction.type,
        amount: transaction.amount,
        category: transaction.category,
        description: `${transaction.description} (Recurring Payment)`,
        is_recurring: false
      })

      if (error) throw error

      // Update the recurring transaction's created_at to reflect the new cycle
      const { error: updateError } = await supabase
        .from('transactions')
        .update({ created_at: new Date().toISOString() })
        .eq('id', transaction.id)

      if (updateError) throw updateError

      await fetchRecurringTransactions()
    } catch (error) {
      console.error('Error marking as paid:', error)
      alert('Failed to mark as paid. Please try again.')
    }
  }

  const handleDeleteRecurring = async (transactionId: string) => {
    if (!confirm('Are you sure you want to delete this recurring transaction?')) return

    try {
      const { error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', transactionId)

      if (error) throw error

      await fetchRecurringTransactions()
    } catch (error) {
      console.error('Error deleting recurring transaction:', error)
      alert('Failed to delete recurring transaction. Please try again.')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'overdue': return 'text-red-600 bg-red-50'
      case 'due': return 'text-yellow-600 bg-yellow-50'
      default: return 'text-green-600 bg-green-50'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'overdue': return <AlertTriangle className="w-4 h-4" />
      case 'due': return <AlertTriangle className="w-4 h-4" />
      default: return <CheckCircle className="w-4 h-4" />
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-lg">Loading recurring transactions...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Recurring Transactions</h2>
          <p className="text-gray-600">Manage your regular income and expenses</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowAddForm(true)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Recurring
          </Button>
          <Button variant="outline" onClick={onClose}>
            <X className="w-4 h-4 mr-2" />
            Close
          </Button>
        </div>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle>Add Recurring Transaction</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddRecurring} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Type</label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={formData.type === 'expense' ? 'default' : 'outline'}
                    onClick={() => setFormData(prev => ({ ...prev, type: 'expense' }))}
                    className="flex-1"
                  >
                    Expense
                  </Button>
                  <Button
                    type="button"
                    variant={formData.type === 'income' ? 'default' : 'outline'}
                    onClick={() => setFormData(prev => ({ ...prev, type: 'income' }))}
                    className="flex-1"
                  >
                    Income
                  </Button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full border rounded-md px-3 py-2"
                  required
                >
                  <option value="">Select a category</option>
                  {RECURRING_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Amount</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                    className="pl-8"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="What is this for?"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Frequency</label>
                <select
                  value={formData.recurring_type}
                  onChange={(e) => setFormData(prev => ({ ...prev, recurring_type: e.target.value as any }))}
                  className="w-full border rounded-md px-3 py-2"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="semi-monthly">Semi-monthly</option>
                </select>
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
                  Add Recurring Transaction
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAddForm(false)
                    setEditingTransaction(null)
                    setFormData({ type: 'expense', amount: '', category: '', description: '', recurring_type: 'monthly' })
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Recurring Transactions List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {recurringTransactions.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No recurring transactions</h3>
            <p className="text-gray-500 mb-4">Set up your regular income and expenses to stay on top of your finances.</p>
            <Button onClick={() => setShowAddForm(true)} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Recurring Transaction
            </Button>
          </div>
        ) : (
          recurringTransactions.map((transaction) => (
            <Card key={transaction.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">{transaction.description}</CardTitle>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleMarkAsPaid(transaction)}
                    className="h-8 w-8 p-0"
                    title="Mark as Paid"
                  >
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteRecurring(transaction.id)}
                    className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Amount</span>
                  <span className={`font-semibold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                    {transaction.type === 'income' ? '+' : '-'}${transaction.amount.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Category</span>
                  <span className="font-medium">{transaction.category}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Frequency</span>
                  <span className="font-medium capitalize">{transaction.recurring_type.replace('-', ' ')}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Next Due</span>
                  <span className="font-medium">
                    {new Date(transaction.next_due!).toLocaleDateString()}
                  </span>
                </div>

                {/* Status */}
                <div className={`flex items-center space-x-2 p-2 rounded-lg ${getStatusColor(transaction.status!)}`}>
                  {getStatusIcon(transaction.status!)}
                  <span className="text-sm font-medium capitalize">
                    {transaction.status}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Summary */}
      {recurringTransactions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Monthly Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-sm text-gray-600">Monthly Income</p>
                <p className="text-lg font-semibold text-green-600">
                  +${recurringTransactions
                    .filter(t => t.type === 'income')
                    .reduce((sum, t) => {
                      switch (t.recurring_type) {
                        case 'weekly': return sum + (t.amount * 4.33)
                        case 'monthly': return sum + t.amount
                        case 'semi-monthly': return sum + (t.amount * 2)
                        default: return sum
                      }
                    }, 0)
                    .toFixed(2)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Monthly Expenses</p>
                <p className="text-lg font-semibold text-red-600">
                  -${recurringTransactions
                    .filter(t => t.type === 'expense')
                    .reduce((sum, t) => {
                      switch (t.recurring_type) {
                        case 'weekly': return sum + (t.amount * 4.33)
                        case 'monthly': return sum + t.amount
                        case 'semi-monthly': return sum + (t.amount * 2)
                        default: return sum
                      }
                    }, 0)
                    .toFixed(2)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
