'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Building2, LogOut } from 'lucide-react'

export function Header() {
  const pathname = usePathname()
  const { data: session } = useSession()

  if (!session) return null

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <Link href="/dashboard" className="flex items-center space-x-2">
              <Building2 className="h-8 w-8 text-primary-600" />
              <span className="text-xl font-bold text-gray-900">Sensr</span>
            </Link>

            <nav className="ml-10 flex items-center space-x-4">
              <Link
                href="/dashboard"
                className={`px-3 py-2 text-sm font-medium rounded-lg ${
                  pathname === '/dashboard'
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                Dashboard
              </Link>
              <Link
                href="/subscriptions"
                className={`px-3 py-2 text-sm font-medium rounded-lg ${
                  pathname === '/subscriptions'
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                Mes requêtes
              </Link>
              <Link
                href="/subscriptions/new"
                className={`px-3 py-2 text-sm font-medium rounded-lg ${
                  pathname === '/subscriptions/new'
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                Nouvelle requête
              </Link>
            </nav>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-700">{session.user.email}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => signOut({ callbackUrl: '/login' })}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Déconnexion
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}
