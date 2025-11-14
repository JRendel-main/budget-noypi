'use client'

import { useEffect } from 'react'
import { createClientComponentClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function Home() {
  const router = useRouter()
  const supabase = createClientComponentClient()

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        router.push('/dashboard')
      } else {
        router.push('/login')
      }
    }
    checkUser()
  }, [router, supabase])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 dark:from-amber-950 dark:via-orange-950 dark:to-yellow-950">
      <div className="text-center">
        <div className="animate-pulse">
          <div className="w-8 h-8 bg-amber-200 dark:bg-amber-800 rounded-full mx-auto mb-4"></div>
        </div>
        <p className="text-sm text-amber-700 dark:text-amber-300">Loading po...</p>
      </div>
    </div>
  )
}
