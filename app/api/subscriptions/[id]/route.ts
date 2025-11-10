import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  apeCodes: z.array(z.string()).min(1).optional(),
  region: z.string().optional(),
  department: z.string().optional(),
  city: z.string().optional(),
  frequency: z.enum(['daily', 'weekly', 'manual']).optional(),
  active: z.boolean().optional(),
  creditCap: z.number().min(1).max(1000).optional()
})

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const subscription = await prisma.subscription.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      },
      include: {
        _count: {
          select: {
            companies: true,
            runs: true
          }
        }
      }
    })

    if (!subscription) {
      return NextResponse.json(
        { error: 'Requête non trouvée' },
        { status: 404 }
      )
    }

    return NextResponse.json(subscription)
  } catch (error) {
    console.error('Error fetching subscription:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de la requête' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const body = await request.json()
    const data = updateSchema.parse(body)

    const subscription = await prisma.subscription.updateMany({
      where: {
        id: params.id,
        userId: session.user.id
      },
      data
    })

    if (subscription.count === 0) {
      return NextResponse.json(
        { error: 'Requête non trouvée' },
        { status: 404 }
      )
    }

    const updated = await prisma.subscription.findUnique({
      where: { id: params.id }
    })

    return NextResponse.json(updated)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      )
    }

    console.error('Error updating subscription:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de la requête' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const result = await prisma.subscription.deleteMany({
      where: {
        id: params.id,
        userId: session.user.id
      }
    })

    if (result.count === 0) {
      return NextResponse.json(
        { error: 'Requête non trouvée' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting subscription:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la suppression de la requête' },
      { status: 500 }
    )
  }
}
