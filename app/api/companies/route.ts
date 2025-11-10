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
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Build where clause
    const where: any = {
      subscription: {
        userId: session.user.id
      }
    }

    if (subscriptionId) {
      where.subscriptionId = subscriptionId
    }

    const [companies, total] = await Promise.all([
      prisma.company.findMany({
        where,
        include: {
          subscription: {
            select: {
              name: true
            }
          }
        },
        orderBy: {
          detectedAt: 'desc'
        },
        take: limit,
        skip: offset
      }),
      prisma.company.count({ where })
    ])

    return NextResponse.json({
      companies,
      total,
      limit,
      offset
    })
  } catch (error) {
    console.error('Error fetching companies:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des entreprises' },
      { status: 500 }
    )
  }
}
