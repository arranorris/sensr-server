import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { inseeService } from '@/lib/services/insee'
import { dropcontactService } from '@/lib/services/dropcontact'
import { emailService } from '@/lib/services/email'

// This endpoint should be called by a cron job at 6:00 AM Europe/Paris
// On Bolt Cloud, you can configure this in the dashboard

export const runtime = 'edge'
export const maxDuration = 300 // 5 minutes

export async function GET(request: Request) {
  try {
    // Verify authorization (optional: add a secret token)
    const authHeader = request.headers.get('authorization')
    const expectedToken = process.env.CRON_SECRET || 'default-secret'

    if (authHeader !== `Bearer ${expectedToken}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get all active daily subscriptions
    const subscriptions = await prisma.subscription.findMany({
      where: {
        active: true,
        frequency: 'daily'
      },
      include: {
        user: {
          select: {
            email: true
          }
        }
      }
    })

    console.log(`Processing ${subscriptions.length} active subscriptions`)

    const results = []

    for (const subscription of subscriptions) {
      try {
        // Create a run record
        const run = await prisma.run.create({
          data: {
            subscriptionId: subscription.id,
            status: 'running'
          }
        })

        // Calculate date range (yesterday)
        const yesterday = new Date()
        yesterday.setDate(yesterday.getDate() - 1)
        yesterday.setHours(0, 0, 0, 0)

        const today = new Date()
        today.setHours(0, 0, 0, 0)

        // Fetch new companies from INSEE
        const inseeCompanies = await inseeService.searchNewCompanies({
          apeCodes: subscription.apeCodes,
          region: subscription.region || undefined,
          department: subscription.department || undefined,
          city: subscription.city || undefined,
          createdAfter: yesterday,
          createdBefore: today
        })

        console.log(`Found ${inseeCompanies.length} companies for subscription ${subscription.name}`)

        // Save companies to database
        const savedCompanies = []
        for (const inseeCompany of inseeCompanies) {
          // Check if already exists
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

        console.log(`Saved ${savedCompanies.length} new companies`)

        // Enrich with Dropcontact (limited by credit cap)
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
          } else {
            await prisma.company.update({
              where: { id: company.id },
              data: {
                enrichedStatus: 'failed'
              }
            })
          }
        }

        console.log(`Enriched ${enrichedCount} companies`)

        // Get final company list for email
        const finalCompanies = await prisma.company.findMany({
          where: {
            subscriptionId: subscription.id,
            detectedAt: {
              gte: yesterday
            }
          },
          orderBy: {
            enrichedAt: 'desc'
          }
        })

        // Send email report
        if (finalCompanies.length > 0) {
          await emailService.sendDailyReport({
            to: subscription.user.email,
            subscriptionName: subscription.name,
            companies: finalCompanies.map(c => ({
              name: c.name,
              siren: c.siren,
              nafCode: c.nafCode,
              nafLabel: c.nafLabel,
              city: c.city,
              creationDate: c.creationDate,
              email: c.email,
              phone: c.phone,
              website: c.website
            })),
            inseeCount: savedCompanies.length,
            enrichedCount
          })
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

        // Update subscription last run
        await prisma.subscription.update({
          where: { id: subscription.id },
          data: {
            lastRunAt: new Date()
          }
        })

        results.push({
          subscriptionId: subscription.id,
          name: subscription.name,
          inseeCount: savedCompanies.length,
          enrichedCount,
          status: 'success'
        })
      } catch (error) {
        console.error(`Error processing subscription ${subscription.id}:`, error)
        results.push({
          subscriptionId: subscription.id,
          name: subscription.name,
          status: 'error',
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    return NextResponse.json({
      success: true,
      processed: subscriptions.length,
      results
    })
  } catch (error) {
    console.error('Cron job error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
