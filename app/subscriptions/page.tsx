'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/layout/header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Play, Trash2, Power, PowerOff, Download } from 'lucide-react'
import { formatDateTime } from '@/lib/utils'
import Link from 'next/link'

interface Subscription {
  id: string
  name: string
  apeCodes: string[]
  region: string | null
  department: string | null
  city: string | null
  frequency: string
  active: boolean
  creditCap: number
  lastRunAt: Date | null
  createdAt: Date
  _count: {
    companies: number
    runs: number
  }
}

export default function SubscriptionsPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchSubscriptions()
    }
  }, [status])

  const fetchSubscriptions = async () => {
    try {
      const response = await fetch('/api/subscriptions')
      if (response.ok) {
        const data = await response.json()
        setSubscriptions(data)
      }
    } catch (error) {
      console.error('Error fetching subscriptions:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRun = async (id: string) => {
    setActionLoading(id)
    try {
      const response = await fetch(`/api/subscriptions/${id}/run`, {
        method: 'POST'
      })

      if (response.ok) {
        alert('Requête lancée avec succès!')
        fetchSubscriptions()
      } else {
        const data = await response.json()
        alert(`Erreur: ${data.error}`)
      }
    } catch (error) {
      alert('Une erreur est survenue')
    } finally {
      setActionLoading(null)
    }
  }

  const handleToggleActive = async (id: string, active: boolean) => {
    setActionLoading(id)
    try {
      const response = await fetch(`/api/subscriptions/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ active: !active })
      })

      if (response.ok) {
        fetchSubscriptions()
      }
    } catch (error) {
      alert('Une erreur est survenue')
    } finally {
      setActionLoading(null)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer la requête "${name}" ?`)) {
      return
    }

    setActionLoading(id)
    try {
      const response = await fetch(`/api/subscriptions/${id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        fetchSubscriptions()
      } else {
        alert('Erreur lors de la suppression')
      }
    } catch (error) {
      alert('Une erreur est survenue')
    } finally {
      setActionLoading(null)
    }
  }

  const handleExport = async (id: string) => {
    try {
      const response = await fetch(`/api/companies/export?subscriptionId=${id}`)
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `entreprises-${id}.csv`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      alert('Erreur lors de l\'export')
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
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Mes requêtes</h1>
            <p className="mt-2 text-gray-600">
              Gérez vos requêtes de détection d&apos;entreprises
            </p>
          </div>
          <Link href="/subscriptions/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle requête
            </Button>
          </Link>
        </div>

        {subscriptions.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-900">Aucune requête</h3>
                <p className="mt-2 text-sm text-gray-500">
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
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {subscriptions.map((subscription) => (
              <Card key={subscription.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <CardTitle>{subscription.name}</CardTitle>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            subscription.active
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {subscription.active ? 'Active' : 'Inactive'}
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                          {subscription.frequency === 'daily'
                            ? 'Quotidienne'
                            : subscription.frequency === 'weekly'
                            ? 'Hebdomadaire'
                            : 'Manuelle'}
                        </span>
                      </div>
                      <CardDescription className="mt-2">
                        Codes APE: {subscription.apeCodes.join(', ')}
                        {subscription.city && ` • Ville: ${subscription.city}`}
                        {subscription.department && ` • Département: ${subscription.department}`}
                        {subscription.region && ` • Région: ${subscription.region}`}
                      </CardDescription>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRun(subscription.id)}
                        disabled={actionLoading === subscription.id}
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Exécuter
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleActive(subscription.id, subscription.active)}
                        disabled={actionLoading === subscription.id}
                      >
                        {subscription.active ? (
                          <>
                            <PowerOff className="h-4 w-4 mr-2" />
                            Désactiver
                          </>
                        ) : (
                          <>
                            <Power className="h-4 w-4 mr-2" />
                            Activer
                          </>
                        )}
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleExport(subscription.id)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Export
                      </Button>

                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleDelete(subscription.id, subscription.name)}
                        disabled={actionLoading === subscription.id}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Entreprises détectées</p>
                      <p className="text-2xl font-semibold">{subscription._count.companies}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Exécutions</p>
                      <p className="text-2xl font-semibold">{subscription._count.runs}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Limite enrichissement</p>
                      <p className="text-2xl font-semibold">{subscription.creditCap}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Dernière exécution</p>
                      <p className="text-sm font-medium">
                        {subscription.lastRunAt
                          ? formatDateTime(subscription.lastRunAt)
                          : 'Jamais'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
