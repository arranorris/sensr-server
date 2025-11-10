'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/layout/header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NAF_CODES } from '@/lib/constants/naf-codes'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function NewSubscriptionPage() {
  const router = useRouter()
  const { data: session, status } = useSession()

  const [name, setName] = useState('')
  const [selectedApeCodes, setSelectedApeCodes] = useState<string[]>([])
  const [region, setRegion] = useState('')
  const [department, setDepartment] = useState('')
  const [city, setCity] = useState('')
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'manual'>('daily')
  const [creditCap, setCreditCap] = useState(200)
  const [active, setActive] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  const handleApeCodeToggle = (code: string) => {
    setSelectedApeCodes((prev) =>
      prev.includes(code)
        ? prev.filter((c) => c !== code)
        : [...prev, code]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!name) {
      setError('Le nom de la requête est requis')
      return
    }

    if (selectedApeCodes.length === 0) {
      setError('Veuillez sélectionner au moins un code APE')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name,
          apeCodes: selectedApeCodes,
          region: region || null,
          department: department || null,
          city: city || null,
          frequency,
          creditCap,
          active
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Une erreur est survenue')
        setLoading(false)
        return
      }

      router.push('/subscriptions')
      router.refresh()
    } catch (err) {
      setError('Une erreur est survenue')
      setLoading(false)
    }
  }

  if (status === 'loading') {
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

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <Link href="/subscriptions" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour aux requêtes
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Nouvelle requête</h1>
          <p className="mt-2 text-gray-600">
            Configurez une nouvelle requête pour détecter les entreprises
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Configuration de la requête</CardTitle>
            <CardDescription>
              Remplissez les champs ci-dessous pour créer votre requête
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              {/* Name */}
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de la requête *
                </label>
                <Input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Restaurants Paris"
                  required
                  disabled={loading}
                />
              </div>

              {/* APE Codes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Codes APE/NAF * ({selectedApeCodes.length} sélectionné{selectedApeCodes.length > 1 ? 's' : ''})
                </label>
                <div className="border border-gray-300 rounded-lg p-4 max-h-64 overflow-y-auto">
                  <div className="space-y-2">
                    {NAF_CODES.map((naf) => (
                      <label key={naf.code} className="flex items-center space-x-3 cursor-pointer hover:bg-gray-50 p-2 rounded">
                        <input
                          type="checkbox"
                          checked={selectedApeCodes.includes(naf.code)}
                          onChange={() => handleApeCodeToggle(naf.code)}
                          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                          disabled={loading}
                        />
                        <span className="text-sm">
                          <span className="font-mono font-medium">{naf.code}</span> - {naf.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Geographic filters */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="region" className="block text-sm font-medium text-gray-700 mb-1">
                    Région
                  </label>
                  <Input
                    id="region"
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="Ex: Île-de-France"
                    disabled={loading}
                  />
                </div>

                <div>
                  <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-1">
                    Département
                  </label>
                  <Input
                    id="department"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Ex: 75"
                    disabled={loading}
                  />
                </div>

                <div>
                  <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-1">
                    Ville
                  </label>
                  <Input
                    id="city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex: Paris"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Frequency */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fréquence d&apos;exécution
                </label>
                <div className="space-y-2">
                  {[
                    { value: 'daily', label: 'Quotidienne (06:00)' },
                    { value: 'weekly', label: 'Hebdomadaire (lundi 06:00)' },
                    { value: 'manual', label: 'Manuelle uniquement' }
                  ].map((freq) => (
                    <label key={freq.value} className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="radio"
                        name="frequency"
                        value={freq.value}
                        checked={frequency === freq.value}
                        onChange={(e) => setFrequency(e.target.value as any)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                        disabled={loading}
                      />
                      <span className="text-sm">{freq.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Credit cap */}
              <div>
                <label htmlFor="creditCap" className="block text-sm font-medium text-gray-700 mb-1">
                  Limite d&apos;enrichissement Dropcontact par exécution
                </label>
                <Input
                  id="creditCap"
                  type="number"
                  min="1"
                  max="1000"
                  value={creditCap}
                  onChange={(e) => setCreditCap(parseInt(e.target.value))}
                  disabled={loading}
                />
                <p className="mt-1 text-sm text-gray-500">
                  Maximum d&apos;entreprises à enrichir par exécution (1-1000)
                </p>
              </div>

              {/* Active */}
              <div className="flex items-center space-x-3">
                <input
                  id="active"
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  disabled={loading}
                />
                <label htmlFor="active" className="text-sm font-medium text-gray-700">
                  Activer cette requête immédiatement
                </label>
              </div>

              <div className="flex justify-end space-x-4 pt-4">
                <Link href="/subscriptions">
                  <Button type="button" variant="outline" disabled={loading}>
                    Annuler
                  </Button>
                </Link>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Création...' : 'Créer la requête'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
