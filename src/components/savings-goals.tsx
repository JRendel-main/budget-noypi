'use client'

import React, { useState, useEffect } from 'react'
import { createClientComponentClient } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Target, PiggyBank, TrendingUp, CheckCircle, X, Edit, Trash2 } from 'lucide-react'

interface SavingsGoal {
  id: string
  name: string
  description?: string
  target_amount: number
  current_amount: number
  target_date?: string
  category: string
  is_completed: boolean
  created_at: string
}

interface SavingsGoalsProps {
  onClose: () => void
}

const GOAL_CATEGORIES = [
  'Emergency Fund',
  'Vacation',
  'Car Purchase',
  'House Down Payment',
  'Investment',
  'Wedding',
  'Education',
  'Medical',
  'Business',
  'Retirement',
  'Other'
]

export default function SavingsGoals({ onClose }: SavingsGoalsProps) {
  const [goals, setGoals] = useState<SavingsGoal[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    target_amount: '',
    target_date: '',
    category: 'Other'
  })

  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchGoals()
  }, [])

  const fetchGoals = async () => {
    try {
      const { data, error } = await supabase
        .from('savings_goals')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setGoals(data || [])
    } catch (error) {
      console.error('Error fetching savings goals:', error)
      setGoals([])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name || !formData.target_amount) {
      alert('Pakiusap punan ang required fields')
      return
    }

    const targetAmount = parseFloat(formData.target_amount)
    if (isNaN(targetAmount) || targetAmount <= 0) {
      alert('Pakiusap maglagay ng valid na target amount')
      return
    }

    setLoading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        alert('Pakiusap mag-sign in muna')
        return
      }

      if (editingGoal) {
        // Update existing goal
        const { error } = await supabase
          .from('savings_goals')
          .update({
            name: formData.name,
            description: formData.description || null,
            target_amount: targetAmount,
            target_date: formData.target_date || null,
            category: formData.category
          })
          .eq('id', editingGoal.id)

        if (error) throw error
      } else {
        // Create new goal
        const { error } = await supabase.from('savings_goals').insert({
          user_id: user.id,
          name: formData.name,
          description: formData.description || null,
          target_amount: targetAmount,
          target_date: formData.target_date || null,
          category: formData.category
        })

        if (error) throw error
      }

      await fetchGoals()
      setFormData({ name: '', description: '', target_amount: '', target_date: '', category: 'Other' })
      setShowAddForm(false)
      setEditingGoal(null)
    } catch (error) {
      console.error(`Error ${editingGoal ? 'updating' : 'creating'} savings goal:`, error)
      alert(`Hindi nagtagumpay ang pag-${editingGoal ? 'update' : 'create'} ng savings goal`)
    } finally {
      setLoading(false)
    }
  }

  const handleEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal)
    setFormData({
      name: goal.name,
      description: goal.description || '',
      target_amount: goal.target_amount.toString(),
      target_date: goal.target_date || '',
      category: goal.category
    })
    setShowAddForm(true)
  }

  const handleDeleteGoal = async (goalId: string) => {
    if (!confirm('Sigurado ka bang gusto mong tanggalin ang savings goal na ito?')) return

    try {
      const { error } = await supabase
        .from('savings_goals')
        .delete()
        .eq('id', goalId)

      if (error) throw error
      await fetchGoals()
    } catch (error) {
      console.error('Error deleting savings goal:', error)
      alert('Hindi nagtagumpay ang pagtanggal ng savings goal')
    }
  }

  const handleAddContribution = async (goalId: string, amount: number) => {
    try {
      const goal = goals.find(g => g.id === goalId)
      if (!goal) return

      const newAmount = goal.current_amount + amount

      const { error } = await supabase
        .from('savings_goals')
        .update({
          current_amount: newAmount,
          is_completed: newAmount >= goal.target_amount
        })
        .eq('id', goalId)

      if (error) throw error
      await fetchGoals()
    } catch (error) {
      console.error('Error adding contribution:', error)
      alert('Hindi nagtagumpay ang pag-add ng contribution')
    }
  }

  const getGoalProgress = (goal: SavingsGoal) => {
    const percentage = Math.min((goal.current_amount / goal.target_amount) * 100, 100)
    return {
      percentage,
      remaining: goal.target_amount - goal.current_amount,
      isCompleted: goal.is_completed || goal.current_amount >= goal.target_amount
    }
  }

  const getGoalStatusColor = (goal: SavingsGoal) => {
    const { isCompleted, percentage } = getGoalProgress(goal)
    if (isCompleted) return 'text-green-600 bg-green-50 border-green-200'
    if (percentage >= 75) return 'text-blue-600 bg-blue-50 border-blue-200'
    if (percentage >= 50) return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    return 'text-gray-600 bg-gray-50 border-gray-200'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-lg">Loading savings goals...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 via-blue-600 to-purple-600 rounded-xl p-6 text-white">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold mb-2">🎯 Savings Goals</h2>
            <p className="text-blue-100">Set and track your financial goals</p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setShowAddForm(true)}
              className="bg-white text-purple-600 hover:bg-purple-50"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Goal
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="border-white text-white hover:bg-white hover:text-purple-600"
            >
              <X className="w-4 h-4 mr-2" />
              Close
            </Button>
          </div>
        </div>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingGoal ? 'Edit Savings Goal' : 'Add New Savings Goal'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Goal Name *</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Emergency Fund, New Car"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full border rounded-md px-3 py-2"
                  >
                    {GOAL_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Description</label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional description of your goal"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Target Amount *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">₱</span>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.target_amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, target_amount: e.target.value }))}
                      className="pl-8"
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Target Date</label>
                  <Input
                    type="date"
                    value={formData.target_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, target_date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" className="flex-1">
                  {editingGoal ? 'Update Goal' : 'Create Goal'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAddForm(false)
                    setEditingGoal(null)
                    setFormData({ name: '', description: '', target_amount: '', target_date: '', category: 'Other' })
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

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {goals.length === 0 ? (
          <div className="col-span-full text-center py-16 bg-gradient-to-br from-green-50 to-blue-50 rounded-xl border-2 border-dashed border-green-200">
            <div className="text-6xl mb-4">🎯</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-3">No Savings Goals Yet</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Start building your financial future! Create savings goals for emergencies, vacations, or big purchases.
            </p>
            <Button
              onClick={() => setShowAddForm(true)}
              className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white font-semibold px-8 py-3 rounded-lg shadow-lg transform hover:scale-105 transition-all"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create Your First Goal! 🚀
            </Button>
          </div>
        ) : (
          goals.map((goal) => {
            const { percentage, remaining, isCompleted } = getGoalProgress(goal)
            const statusColor = getGoalStatusColor(goal)

            return (
              <Card key={goal.id} className={`border-2 ${isCompleted ? 'border-green-300 bg-green-50' : 'border-gray-200'} shadow-lg hover:shadow-xl transition-all transform hover:scale-105`}>
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${isCompleted ? 'bg-green-100' : 'bg-blue-100'}`}>
                        {isCompleted ? (
                          <CheckCircle className="w-6 h-6 text-green-600" />
                        ) : (
                          <Target className="w-6 h-6 text-blue-600" />
                        )}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{goal.name}</CardTitle>
                        <p className="text-sm text-muted-foreground">{goal.category}</p>
                      </div>
                    </div>
                    <div className="flex space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditGoal(goal)}
                        className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteGoal(goal.id)}
                        className="h-8 w-8 p-0 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {goal.description && (
                    <p className="text-sm text-gray-600">{goal.description}</p>
                  )}

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progress</span>
                      <span className="font-semibold">{percentage.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full transition-all duration-500 ${
                          isCompleted ? 'bg-green-500' : percentage >= 75 ? 'bg-blue-500' : percentage >= 50 ? 'bg-yellow-500' : 'bg-gray-400'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Current</p>
                      <p className="font-semibold text-green-600">₱{goal.current_amount.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Target</p>
                      <p className="font-semibold">₱{goal.target_amount.toFixed(2)}</p>
                    </div>
                  </div>

                  {!isCompleted && (
                    <div>
                      <p className="text-xs text-muted-foreground">Remaining</p>
                      <p className="font-semibold text-orange-600">₱{remaining.toFixed(2)}</p>
                    </div>
                  )}

                  {goal.target_date && (
                    <div>
                      <p className="text-xs text-muted-foreground">Target Date</p>
                      <p className="text-sm">{new Date(goal.target_date).toLocaleDateString()}</p>
                    </div>
                  )}

                  <div className={`p-3 rounded-lg border ${statusColor}`}>
                    <p className="text-sm font-medium">
                      {isCompleted ? '🎉 Goal Achieved!' : percentage >= 75 ? '🚀 Almost There!' : percentage >= 50 ? '📈 Good Progress!' : '🌱 Just Starting!'}
                    </p>
                  </div>

                  {!isCompleted && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAddContribution(goal.id, 100)}
                        className="flex-1"
                      >
                        +₱100
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAddContribution(goal.id, 500)}
                        className="flex-1"
                      >
                        +₱500
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAddContribution(goal.id, 1000)}
                        className="flex-1"
                      >
                        +₱1000
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Summary */}
      {goals.length > 0 && (
        <Card className="border-2 border-purple-300 bg-gradient-to-r from-purple-50 to-pink-50">
          <CardHeader className="bg-gradient-to-r from-purple-100 to-pink-100">
            <CardTitle className="flex items-center text-purple-800">
              📊 Goals Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="text-center">
                <p className="text-sm text-gray-600">Total Goals</p>
                <p className="text-2xl font-bold text-purple-600">{goals.length}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-green-600">{goals.filter(g => g.is_completed).length}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Total Target</p>
                <p className="text-2xl font-bold text-blue-600">₱{goals.reduce((sum, g) => sum + g.target_amount, 0).toFixed(2)}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Total Saved</p>
                <p className="text-2xl font-bold text-green-600">₱{goals.reduce((sum, g) => sum + g.current_amount, 0).toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
