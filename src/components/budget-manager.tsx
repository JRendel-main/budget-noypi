'use client'

import React, { useState, useEffect } from 'react'
import { createClientComponentClient } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Target, AlertTriangle, CheckCircle, X, Coins, PiggyBank, TrendingUp } from 'lucide-react'

interface Budget {
  id: string
  category: string
  amount: number
  spent: number
  period: 'monthly' | 'weekly'
  created_at: string
}

interface BudgetManagerProps {
  onClose: () => void
}

const BUDGET_CATEGORIES = [
  'Pagkain at Inumin',
  'Sasakyan',
  'Pamimili',
  'Libangan',
  'Babayaran at Utilities',
  'Kalusugan',
  'Edukasyon',
  'Bakasyon',
  'Personal Care',
  'Bahay at Hardin',
  'Subscriptions',
  'Iba pa'
]

export default function BudgetManager({ onClose }: BudgetManagerProps) {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
    period: 'monthly' as 'monthly' | 'weekly'
  })

  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchBudgets()
  }, [])

  const fetchBudgets = async () => {
    try {
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      // Calculate spent amounts from transactions
      await calculateSpentAmounts(data || [])
    } catch (error) {
      console.error('Error fetching budgets:', error)
      setBudgets([])
    } finally {
      setLoading(false)
    }
  }

  const calculateSpentAmounts = async (budgetList: Omit<Budget, 'spent'>[]) => {
    try {
      const now = new Date()
      const currentMonth = now.getMonth()
      const currentYear = now.getFullYear()

      // Get transactions for current period
      const { data: transactions, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('type', 'expense')
        .gte('created_at', new Date(currentYear, currentMonth, 1).toISOString())

      if (error) throw error

      const budgetsWithSpent = budgetList.map(budget => {
        const spent = transactions
          ?.filter(t => t.category === budget.category)
          .reduce((sum, t) => sum + t.amount, 0) || 0

        return { ...budget, spent }
      })

      setBudgets(budgetsWithSpent)
    } catch (error) {
      console.error('Error calculating spent amounts:', error)
      setBudgets(budgetList.map(b => ({ ...b, spent: 0 })))
    }
  }

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.category || !formData.amount) {
      alert('Pakiusap punan ang lahat ng field')
      return
    }

    const amount = parseFloat(formData.amount)
    if (isNaN(amount) || amount <= 0) {
      alert('Pakiusap maglagay ng valid na halaga')
      return
    }

    setLoading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        alert('Pakiusap mag-sign in muna')
        return
      }

      const { error } = await supabase.from('budgets').insert({
        user_id: user.id,
        category: formData.category,
        amount,
        period: formData.period,
        spent: 0
      })

      if (error) throw error

      await fetchBudgets()
      setFormData({ category: '', amount: '', period: 'monthly' })
      setShowAddForm(false)
    } catch (error) {
      console.error('Error adding budget:', error)
      alert('Hindi nagtagumpay ang pagdagdag ng budget. Subukang muli.')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteBudget = async (budgetId: string) => {
    if (!confirm('Sigurado ka bang gusto mong tanggalin ang budget na ito?')) return

    try {
      const { error } = await supabase
        .from('budgets')
        .delete()
        .eq('id', budgetId)

      if (error) throw error

      await fetchBudgets()
    } catch (error) {
      console.error('Error deleting budget:', error)
      alert('Hindi nagtagumpay ang pagtanggal ng budget. Subukang muli.')
    }
  }

  const getBudgetStatus = (budget: Budget) => {
    const percentage = (budget.spent / budget.amount) * 100
    if (percentage >= 100) return { status: 'over', color: 'text-red-600 bg-red-50', icon: AlertTriangle, message: 'Over Budget! 🚨' }
    if (percentage >= 80) return { status: 'warning', color: 'text-yellow-600 bg-yellow-50', icon: AlertTriangle, message: 'Malapit sa Limit ⚠️' }
    return { status: 'good', color: 'text-green-600 bg-green-50', icon: CheckCircle, message: 'On Track! ✅' }
  }

  const getCategoryIcon = (category: string) => {
    const iconMap: { [key: string]: React.ComponentType<any> } = {
      'Pagkain at Inumin': Coins,
      'Sasakyan': TrendingUp,
      'Pamimili': Target,
      'Libangan': PiggyBank,
    }
    const IconComponent = iconMap[category] || Target
    return <IconComponent className="w-6 h-6" />
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-lg text-blue-600">Naglo-load ng mga budget... 🎯</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with Pinoy styling */}
      <div className="bg-gradient-to-r from-blue-600 via-red-500 to-yellow-500 p-6 rounded-xl text-white">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold mb-2">💰 Budget Ko, Budget Mo!</h2>
            <p className="text-blue-100">Itakda at subaybayan ang mga gastos mo</p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setShowAddForm(true)}
              className="bg-white text-blue-600 hover:bg-blue-50 font-semibold"
            >
              <Plus className="w-4 h-4 mr-2" />
              Magdagdag ng Budget
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="border-white text-white hover:bg-white hover:text-blue-600"
            >
              <X className="w-4 h-4 mr-2" />
              Isara
            </Button>
          </div>
        </div>
      </div>

      {/* Add Budget Form with Pinoy styling */}
      {showAddForm && (
        <Card className="border-2 border-blue-200 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-yellow-50">
            <CardTitle className="flex items-center text-blue-800">
              <PiggyBank className="w-6 h-6 mr-2 text-yellow-600" />
              Magdagdag ng Bagong Budget 🎯
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleAddBudget} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Kategorya</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full border-2 border-blue-200 rounded-lg px-4 py-3 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                  required
                >
                  <option value="">Pumili ng kategorya</option>
                  {BUDGET_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Halaga ng Budget</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 font-semibold">₱</span>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                    className="pl-12 border-2 border-blue-200 rounded-lg px-4 py-3 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all text-lg"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Panahon</label>
                <select
                  value={formData.period}
                  onChange={(e) => setFormData(prev => ({ ...prev, period: e.target.value as any }))}
                  className="w-full border-2 border-blue-200 rounded-lg px-4 py-3 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                >
                  <option value="monthly">Buwan-buwan</option>
                  <option value="weekly">Linggo-linggo</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-3 rounded-lg transition-all"
                  disabled={loading}
                >
                  {loading ? 'Nagdadagdag...' : 'Idagdag ang Budget! 🎉'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 border-2 border-gray-300 hover:border-gray-400 py-3 rounded-lg transition-all"
                >
                  Kanselahin
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Budgets List with Pinoy styling */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {budgets.length === 0 ? (
          <div className="col-span-full text-center py-16 bg-gradient-to-br from-blue-50 to-yellow-50 rounded-xl border-2 border-dashed border-blue-200">
            <div className="text-6xl mb-4">🎯</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-3">Walang Budget na Naka-set</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Gumawa ng iyong unang budget para masubaybayan ang iyong mga gastos at makatipid!
            </p>
            <Button
              onClick={() => setShowAddForm(true)}
              className="bg-gradient-to-r from-blue-600 to-red-500 hover:from-blue-700 hover:to-red-600 text-white font-semibold px-8 py-3 rounded-lg shadow-lg transform hover:scale-105 transition-all"
            >
              <Plus className="w-5 h-5 mr-2" />
              Gumawa ng Unang Budget Ko! 🚀
            </Button>
          </div>
        ) : (
          budgets.map((budget) => {
            const { status, color, icon: StatusIcon, message } = getBudgetStatus(budget)
            const percentage = Math.min((budget.spent / budget.amount) * 100, 100)

            return (
              <Card key={budget.id} className="border-2 border-blue-100 shadow-lg hover:shadow-xl transition-all transform hover:scale-105 bg-gradient-to-br from-white to-blue-50">
                <CardHeader className="bg-gradient-to-r from-blue-100 to-yellow-100 pb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-white rounded-full shadow-md">
                        {getCategoryIcon(budget.category)}
                      </div>
                      <CardTitle className="text-lg font-bold text-gray-800">{budget.category}</CardTitle>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteBudget(budget.id)}
                      className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                      <p className="text-xs text-gray-600 font-medium">BUDGET</p>
                      <p className="text-lg font-bold text-blue-600">₱{budget.amount.toFixed(2)}</p>
                    </div>
                    <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                      <p className="text-xs text-gray-600 font-medium">GASTOS</p>
                      <p className={`text-lg font-bold ${budget.spent > budget.amount ? 'text-red-600' : 'text-green-600'}`}>
                        ₱{budget.spent.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                    <p className="text-xs text-gray-600 font-medium">NATITIRA</p>
                    <p className={`text-xl font-bold ${budget.spent > budget.amount ? 'text-red-600' : 'text-green-600'}`}>
                      ₱{(budget.amount - budget.spent).toFixed(2)}
                    </p>
                  </div>

                  {/* Progress Bar with Pinoy styling */}
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm font-medium">
                      <span>Progress</span>
                      <span className="font-bold">{percentage.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-4 shadow-inner overflow-hidden">
                      <div
                        className={`h-4 rounded-full transition-all duration-500 ${
                          status === 'over' ? 'bg-gradient-to-r from-red-500 to-red-600' :
                          status === 'warning' ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' :
                          'bg-gradient-to-r from-green-400 to-green-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Status with Pinoy styling */}
                  <div className={`flex items-center justify-center space-x-2 p-3 rounded-lg ${color} border-2 ${
                    status === 'over' ? 'border-red-300' :
                    status === 'warning' ? 'border-yellow-300' : 'border-green-300'
                  }`}>
                    <StatusIcon className="w-5 h-5" />
                    <span className="text-sm font-bold">
                      {message}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Summary with Pinoy styling */}
      {budgets.length > 0 && (
        <Card className="border-2 border-yellow-300 bg-gradient-to-r from-yellow-50 to-blue-50">
          <CardHeader className="bg-gradient-to-r from-yellow-100 to-blue-100">
            <CardTitle className="flex items-center text-gray-800">
              📊 Buwanang Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="text-center p-4 bg-white rounded-xl shadow-md">
                <p className="text-sm text-gray-600 font-medium mb-2">Total Budget</p>
                <p className="text-2xl font-bold text-blue-600">
                  ₱{budgets.reduce((sum, b) => sum + b.amount, 0).toFixed(2)}
                </p>
              </div>
              <div className="text-center p-4 bg-white rounded-xl shadow-md">
                <p className="text-sm text-gray-600 font-medium mb-2">Total Gastos</p>
                <p className="text-2xl font-bold text-red-600">
                  ₱{budgets.reduce((sum, b) => sum + b.spent, 0).toFixed(2)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
