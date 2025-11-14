'use client'

import { useState } from 'react'
import { createClientComponentClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useRouter } from 'next/navigation'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClientComponentClient()

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email,
      password,
    })
    if (error) {
      alert(error.message)
    } else {
      alert('Check your email for confirmation')
      router.push('/login')
    }
    setLoading(false)
  }

  const handleGoogleSignup = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    })
    if (error) {
      alert(error.message)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-blue-950 dark:via-indigo-950 dark:to-purple-950 p-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Filipino-inspired header */}
        <div className="text-center space-y-3">
          <div className="text-5xl">🇵🇭</div>
          <h1 className="text-2xl font-light text-blue-900 dark:text-blue-100">Halina't magsimula!</h1>
          <p className="text-base text-blue-700 dark:text-blue-300 px-2">Sumali sa thousands ng Pinoy na nagtatrack ng budget</p>
        </div>

        <form onSubmit={handleSignup} className="space-y-5">
          <div className="space-y-4">
            <Input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-12 text-base bg-white/90 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800"
            />
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="h-12 text-base bg-white/90 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800"
            />
          </div>

          <Button
            type="submit"
            className="w-full h-12 text-base bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium shadow-lg active:scale-95 transition-transform"
            disabled={loading}
          >
            {loading ? 'Lumilikha...' : 'Lumikha ng account'}
          </Button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-blue-200 dark:border-blue-800" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 text-blue-700 dark:text-blue-300 font-medium">o</span>
          </div>
        </div>

        <Button
          variant="outline"
          onClick={handleGoogleSignup}
          className="w-full h-12 text-base border-blue-300 dark:border-blue-700 bg-white/70 dark:bg-blue-950/40 hover:bg-white dark:hover:bg-blue-950/60 text-blue-900 dark:text-blue-100 active:scale-95 transition-transform"
        >
          Magpatuloy sa Google
        </Button>

        <div className="text-center pt-2">
          <span className="text-base text-blue-700 dark:text-blue-300">May account na? </span>
          <a href="/login" className="text-base text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
            Mag-sign in
          </a>
        </div>
      </div>
    </div>
  )
}
