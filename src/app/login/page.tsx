'use client'

import { useState } from 'react'
import { createClientComponentClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClientComponentClient()

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) {
      alert(error.message)
    } else {
      router.push('/dashboard')
    }
    setLoading(false)
  }

  const handleGoogleLogin = async () => {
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 dark:from-amber-950 dark:via-orange-950 dark:to-yellow-950 p-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Filipino-inspired header */}
        <div className="text-center space-y-3">
          <div className="text-5xl">🇵🇭</div>
          <h1 className="text-2xl font-light text-amber-900 dark:text-amber-100">Magandang araw!</h1>
          <p className="text-base text-amber-700 dark:text-amber-300 px-2">Welcome back sa iyong budget journey</p>
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-5">
          <div className="space-y-4">
            <Input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-12 text-base bg-white/90 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800"
            />
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="h-12 text-base bg-white/90 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800"
            />
          </div>

          <Button
            type="submit"
            className="w-full h-12 text-base bg-gradient-to-r from-red-600 to-blue-600 hover:from-red-700 hover:to-blue-700 text-white font-medium shadow-lg active:scale-95 transition-transform"
            disabled={loading}
          >
            {loading ? 'Sumasali...' : 'Sumali'}
          </Button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-amber-200 dark:border-amber-800" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950 dark:to-yellow-950 text-amber-700 dark:text-amber-300 font-medium">o</span>
          </div>
        </div>

        <Button
          variant="outline"
          onClick={handleGoogleLogin}
          className="w-full h-12 text-base border-amber-300 dark:border-amber-700 bg-white/70 dark:bg-amber-950/40 hover:bg-white dark:hover:bg-amber-950/60 text-amber-900 dark:text-amber-100 active:scale-95 transition-transform"
        >
          Magpatuloy sa Google
        </Button>

        <div className="text-center pt-2">
          <span className="text-base text-amber-700 dark:text-amber-300">Wala pang account? </span>
          <a href="/signup" className="text-base text-red-600 dark:text-red-400 hover:underline font-medium">
            Mag-sign up
          </a>
        </div>
      </div>
    </div>
  )
}
