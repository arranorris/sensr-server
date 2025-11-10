import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const subscriptionSchema = z.object({
  name: z.string().min(1, 'Le nom est requis'),
  apeCodes: z.array(z.string()).min(1, 'Au moins un code APE est requis'),
  region: z.string().optional(),
  department: z.string().optional(),
  city: z.string().optional(),
  frequency: z.enum(['daily', 'weekly', 'manual']).default('daily'),
  active: z.boolean().default(true),
  creditCap: z.number().min(1).max(1000).default(200)
})

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const subscriptions = await prisma.subscription.findMany({
      where: {
        userId: session.user.id
      },
      include: {
        _count: {
          select: {
            companies: true,
            runs: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json(subscriptions)
  } catch (error) {
    console.error('Error fetching subscriptions:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des requêtes' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const body = await request.json()
    const data = subscriptionSchema.parse(body)

    const subscription = await prisma.subscription.create({
      data: {
        ...data,
        userId: session.user.id
      }
    })

    return NextResponse.json(subscription, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      )
    }

    console.error('Error creating subscription:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la création de la requête' },
      { status: 500 }
    )
  }
}
