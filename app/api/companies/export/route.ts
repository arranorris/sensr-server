import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const subscriptionId = searchParams.get('subscriptionId')

    // Build where clause
    const where: any = {
      subscription: {
        userId: session.user.id
      }
    }

    if (subscriptionId) {
      where.subscriptionId = subscriptionId
    }

    const companies = await prisma.company.findMany({
      where,
      orderBy: {
        detectedAt: 'desc'
      }
    })

    // Generate CSV
    const headers = [
      'Nom',
      'SIREN',
      'SIRET',
      'Code NAF',
      'Libellé NAF',
      'Adresse',
      'Code postal',
      'Ville',
      'Département',
      'Région',
      'Date création',
      'Email',
      'Téléphone',
      'Site web',
      'Date détection',
      'Date enrichissement'
    ]

    const rows = companies.map(company => [
      company.name,
      company.siren,
      company.siret || '',
      company.nafCode,
      company.nafLabel || '',
      company.address || '',
      company.postalCode || '',
      company.city || '',
      company.department || '',
      company.region || '',
      company.creationDate.toLocaleDateString('fr-FR'),
      company.email || '',
      company.phone || '',
      company.website || '',
      company.detectedAt.toLocaleDateString('fr-FR'),
      company.enrichedAt?.toLocaleDateString('fr-FR') || ''
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    // Add BOM for Excel compatibility
    const bom = '\uFEFF'
    const csvWithBom = bom + csvContent

    return new NextResponse(csvWithBom, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="entreprises-${new Date().toISOString().split('T')[0]}.csv"`
      }
    })
  } catch (error) {
    console.error('Error exporting companies:', error)
    return NextResponse.json(
      { error: 'Erreur lors de l\'export' },
      { status: 500 }
    )
  }
}
