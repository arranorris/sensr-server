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

    // Get all user's subscriptions
    const userSubscriptions = await prisma.subscription.findMany({
      where: {
        userId: session.user.id
      },
      select: {
        id: true
      }
    })

    const subscriptionIds = userSubscriptions.map(s => s.id)

    // Get stats
    const [
      totalCompanies,
      enrichedCompanies,
      companiesWithEmail,
      activeSubscriptions,
      recentCompanies
    ] = await Promise.all([
      prisma.company.count({
        where: {
          subscriptionId: { in: subscriptionIds }
        }
      }),
      prisma.company.count({
        where: {
          subscriptionId: { in: subscriptionIds },
          enrichedAt: { not: null }
        }
      }),
      prisma.company.count({
        where: {
          subscriptionId: { in: subscriptionIds },
          email: { not: null }
        }
      }),
      prisma.subscription.count({
        where: {
          userId: session.user.id,
          active: true
        }
      }),
      prisma.company.findMany({
        where: {
          subscriptionId: { in: subscriptionIds }
        },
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
        take: 10
      })
    ])

    return NextResponse.json({
      totalCompanies,
      enrichedCompanies,
      companiesWithEmail,
      activeSubscriptions,
      recentCompanies
    })
  } catch (error) {
    console.error('Error fetching stats:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des statistiques' },
      { status: 500 }
    )
  }
}
