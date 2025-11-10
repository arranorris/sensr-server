import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { inseeService } from '@/lib/services/insee'
import { dropcontactService } from '@/lib/services/dropcontact'

// Manual run of a subscription
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Get subscription
    const subscription = await prisma.subscription.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      }
    })

    if (!subscription) {
      return NextResponse.json(
        { error: 'Requête non trouvée' },
        { status: 404 }
      )
    }

    // Create run record
    const run = await prisma.run.create({
      data: {
        subscriptionId: subscription.id,
        status: 'running'
      }
    })

    // Calculate date range (last 7 days)
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    weekAgo.setHours(0, 0, 0, 0)

    const today = new Date()

    try {
      // Fetch new companies from INSEE
      const inseeCompanies = await inseeService.searchNewCompanies({
        apeCodes: subscription.apeCodes,
        region: subscription.region || undefined,
        department: subscription.department || undefined,
        city: subscription.city || undefined,
        createdAfter: weekAgo,
        createdBefore: today
      })

      // Save companies to database
      const savedCompanies = []
      for (const inseeCompany of inseeCompanies) {
        const existing = await prisma.company.findUnique({
          where: {
            subscriptionId_siren: {
              subscriptionId: subscription.id,
              siren: inseeCompany.siren
            }
          }
        })

        if (!existing) {
          const company = await prisma.company.create({
            data: {
              subscriptionId: subscription.id,
              siren: inseeCompany.siren,
              siret: inseeCompany.siret,
              name:
                inseeCompany.denominationUniteLegale ||
                inseeCompany.denominationUsuelleEtablissement ||
                'Entreprise sans nom',
              nafCode:
                inseeCompany.activitePrincipaleUniteLegale ||
                inseeCompany.activitePrincipaleEtablissement ||
                '0000Z',
              address: [
                inseeCompany.numeroVoieEtablissement,
                inseeCompany.typeVoieEtablissement,
                inseeCompany.libelleVoieEtablissement
              ]
                .filter(Boolean)
                .join(' ') || null,
              postalCode: inseeCompany.codePostalEtablissement || null,
              city: inseeCompany.libelleCommuneEtablissement || null,
              department: inseeCompany.codeCommuneEtablissement?.substring(0, 2) || null,
              creationDate: inseeCompany.dateCreationUniteLegale
                ? new Date(inseeCompany.dateCreationUniteLegale)
                : new Date(),
              enrichedStatus: 'pending'
            }
          })
          savedCompanies.push(company)
        }
      }

      // Enrich with Dropcontact
      const toEnrich = savedCompanies.slice(0, subscription.creditCap)
      let enrichedCount = 0

      for (const company of toEnrich) {
        const enriched = await dropcontactService.enrichCompany({
          companyName: company.name,
          siren: company.siren,
          website: company.website || undefined
        })

        if (enriched) {
          await prisma.company.update({
            where: { id: company.id },
            data: {
              email: enriched.email?.[0] || null,
              phone: enriched.phone || null,
              website: enriched.website || null,
              enrichedAt: new Date(),
              enrichedStatus: 'success'
            }
          })
          enrichedCount++
        }
      }

      // Update run record
      await prisma.run.update({
        where: { id: run.id },
        data: {
          endedAt: new Date(),
          inseeCount: savedCompanies.length,
          enrichedCount,
          status: 'completed'
        }
      })

      // Update subscription
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          lastRunAt: new Date()
        }
      })

      return NextResponse.json({
        success: true,
        inseeCount: savedCompanies.length,
        enrichedCount,
        runId: run.id
      })
    } catch (error) {
      // Update run as failed
      await prisma.run.update({
        where: { id: run.id },
        data: {
          endedAt: new Date(),
          status: 'failed',
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      })

      throw error
    }
  } catch (error) {
    console.error('Error running subscription:', error)
    return NextResponse.json(
      { error: 'Erreur lors de l\'exécution de la requête' },
      { status: 500 }
    )
  }
}
