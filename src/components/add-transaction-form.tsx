'use client'

import React, { useState } from 'react'
import { createClientComponentClient } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { X, Plus } from 'lucide-react'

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

interface AddTransactionFormProps {
  onClose: () => void
  onSuccess: () => void
  editingTransaction?: Transaction | null
}

const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Bills & Utilities',
  'Healthcare',
  'Education',
  'Travel',
  'Personal Care',
  'Home & Garden',
  'Subscriptions',
  'Other'
]

const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Investment',
  'Gift',
  'Other'
]

export default function AddTransactionForm({ onClose, onSuccess, editingTransaction }: AddTransactionFormProps) {
  const [formData, setFormData] = useState({
    type: 'expense' as 'income' | 'expense',
    amount: '',
    category: '',
    description: '',
    is_recurring: false,
    recurring_type: '' as '' | 'weekly' | 'monthly' | 'semi-monthly'
  })
  const [loading, setLoading] = useState(false)
  const [customCategory, setCustomCategory] = useState('')
  const [showCustomCategory, setShowCustomCategory] = useState(false)

  const supabase = createClientComponentClient()
  const isEditing = !!editingTransaction

  // Initialize form data when editing
  React.useEffect(() => {
    if (editingTransaction) {
      setFormData({
        type: editingTransaction.type,
        amount: editingTransaction.amount.toString(),
        category: editingTransaction.category,
        description: editingTransaction.description,
        is_recurring: editingTransaction.is_recurring,
        recurring_type: (editingTransaction.recurring_type as '' | 'weekly' | 'monthly' | 'semi-monthly') || ''
      })
    }
  }, [editingTransaction])

  const categories = formData.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES

  const handleSubmit = async (e: React.FormEvent) => {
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

      if (isEditing && editingTransaction) {
        // Update existing transaction
        const { error } = await supabase
          .from('transactions')
          .update({
            type: formData.type,
            amount,
            category: showCustomCategory ? customCategory : formData.category,
            description: formData.description,
            is_recurring: formData.is_recurring,
            recurring_type: formData.is_recurring ? formData.recurring_type : null
          })
          .eq('id', editingTransaction.id)

        if (error) throw error
      } else {
        // Create new transaction
        const { error } = await supabase.from('transactions').insert({
          user_id: user.id,
          type: formData.type,
          amount,
          category: showCustomCategory ? customCategory : formData.category,
          description: formData.description,
          is_recurring: formData.is_recurring,
          recurring_type: formData.is_recurring ? formData.recurring_type : null
        })

        if (error) throw error
      }

      onSuccess()
      onClose()
    } catch (error) {
      console.error(`Error ${isEditing ? 'updating' : 'adding'} transaction:`, error)
      alert(`Failed to ${isEditing ? 'update' : 'add'} transaction. Please try again.`)
    } finally {
      setLoading(false)
    }
  }

  const handleTypeChange = (type: 'income' | 'expense') => {
    setFormData(prev => ({
      ...prev,
      type,
      category: '',
      is_recurring: false,
      recurring_type: ''
    }))
    setShowCustomCategory(false)
    setCustomCategory('')
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-md max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{isEditing ? 'Edit Transaction' : 'Add Transaction'}</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Transaction Type */}
            <div>
              <label className="block text-sm font-medium mb-2">Type</label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={formData.type === 'expense' ? 'default' : 'outline'}
                  onClick={() => handleTypeChange('expense')}
                  className="flex-1"
                >
                  Expense
                </Button>
                <Button
                  type="button"
                  variant={formData.type === 'income' ? 'default' : 'outline'}
                  onClick={() => handleTypeChange('income')}
                  className="flex-1"
                >
                  Income
                </Button>
              </div>
            </div>

            {/* Amount */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Amount <span className="text-red-500">*</span>
              </label>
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

            {/* Category */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              {!showCustomCategory ? (
                <div className="space-y-2">
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full border rounded-md px-3 py-2"
                    required
                  >
                    <option value="">Select a category</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCustomCategory(true)}
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Custom Category
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Input
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Enter custom category"
                    required
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowCustomCategory(false)
                      setCustomCategory('')
                    }}
                    className="w-full"
                  >
                    Use Preset Category
                  </Button>
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Description <span className="text-red-500">*</span>
              </label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="What was this for?"
                required
              />
            </div>

            {/* Recurring Transaction */}
            <div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={formData.is_recurring}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    is_recurring: e.target.checked,
                    recurring_type: e.target.checked ? prev.recurring_type : ''
                  }))}
                  className="rounded"
                />
                <span className="text-sm font-medium">This is a recurring transaction</span>
              </label>
            </div>

            {/* Recurring Type */}
            {formData.is_recurring && (
              <div>
                <label className="block text-sm font-medium mb-1">Recurring Frequency</label>
                <select
                  value={formData.recurring_type}
                  onChange={(e) => setFormData(prev => ({ ...prev, recurring_type: e.target.value as any }))}
                  className="w-full border rounded-md px-3 py-2"
                  required
                >
                  <option value="">Select frequency</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="semi-monthly">Semi-monthly</option>
                </select>
              </div>
            )}

            {/* Submit Buttons */}
            <div className="flex gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1"
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-blue-600 hover:bg-blue-700"
                disabled={loading}
              >
                {loading ? (isEditing ? 'Updating...' : 'Adding...') : (isEditing ? 'Update Transaction' : 'Add Transaction')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
