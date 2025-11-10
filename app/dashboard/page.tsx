'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/layout/header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Building2, Mail, TrendingUp, Activity, Plus } from 'lucide-react'
import { formatDateTime } from '@/lib/utils'
import Link from 'next/link'

interface Stats {
  totalCompanies: number
  enrichedCompanies: number
  companiesWithEmail: number
  activeSubscriptions: number
  recentCompanies: Array<{
    id: string
    name: string
    siren: string
    nafCode: string
    city: string | null
    email: string | null
    website: string | null
    detectedAt: Date
    subscription: {
      name: string
    }
  }>
}

export default function DashboardPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchStats()
    }
  }, [status])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center h-96">
          <div className="text-gray-500">Chargement...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-2 text-gray-600">
            Vue d&apos;ensemble de vos requêtes et résultats
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Entreprises détectées</CardTitle>
              <Building2 className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalCompanies || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Données enrichies</CardTitle>
              <TrendingUp className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.enrichedCompanies || 0}</div>
              <p className="text-xs text-gray-500 mt-1">
                {stats?.totalCompanies
                  ? Math.round((stats.enrichedCompanies / stats.totalCompanies) * 100)
                  : 0}
                % du total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Emails trouvés</CardTitle>
              <Mail className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.companiesWithEmail || 0}</div>
              <p className="text-xs text-gray-500 mt-1">
                {stats?.enrichedCompanies
                  ? Math.round((stats.companiesWithEmail / stats.enrichedCompanies) * 100)
                  : 0}
                % des enrichies
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Requêtes actives</CardTitle>
              <Activity className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.activeSubscriptions || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Companies */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Dernières entreprises détectées</CardTitle>
                <CardDescription>
                  Les 10 dernières entreprises trouvées par vos requêtes
                </CardDescription>
              </div>
              <Link href="/subscriptions/new">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nouvelle requête
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {stats?.recentCompanies && stats.recentCompanies.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Nom</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">SIREN</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">APE</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Ville</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Email</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Site</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Requête</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Détecté le</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentCompanies.map((company) => (
                      <tr key={company.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm">{company.name}</td>
                        <td className="py-3 px-4 text-sm font-mono">{company.siren}</td>
                        <td className="py-3 px-4 text-sm font-mono">{company.nafCode}</td>
                        <td className="py-3 px-4 text-sm">{company.city || '-'}</td>
                        <td className="py-3 px-4 text-sm">
                          {company.email ? (
                            <a href={`mailto:${company.email}`} className="text-primary-600 hover:underline">
                              {company.email}
                            </a>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="py-3 px-4 text-sm">
                          {company.website ? (
                            <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                              Visiter
                            </a>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="py-3 px-4 text-sm">{company.subscription.name}</td>
                        <td className="py-3 px-4 text-sm text-gray-500">
                          {formatDateTime(company.detectedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <Building2 className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune entreprise détectée</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Créez votre première requête pour commencer à détecter de nouvelles entreprises.
                </p>
                <div className="mt-6">
                  <Link href="/subscriptions/new">
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Créer une requête
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
