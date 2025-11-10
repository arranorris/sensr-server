// Service for Dropcontact API
// Documentation: https://www.dropcontact.com/api-documentation

interface DropcontactRequest {
  data: Array<{
    first_name?: string
    last_name?: string
    full_name?: string
    email?: string
    phone?: string
    website?: string
    company?: string
    siren?: string
  }>
}

interface DropcontactResponse {
  success: boolean
  request_id?: string
  credits_left?: number
  error?: string
}

interface DropcontactResult {
  email?: string[]
  phone?: string
  website?: string
  company?: string
  siren?: string
  linkedin?: string
  qualification?: string
}

export class DropcontactService {
  private apiKey: string

  constructor() {
    const apiKey = process.env.DROPCONTACT_API_KEY
    if (!apiKey) {
      throw new Error('DROPCONTACT_API_KEY not configured')
    }
    this.apiKey = apiKey
  }

  async enrichCompany(data: {
    companyName: string
    siren?: string
    website?: string
  }): Promise<DropcontactResult | null> {
    try {
      const requestBody: DropcontactRequest = {
        data: [
          {
            company: data.companyName,
            siren: data.siren,
            website: data.website
          }
        ]
      }

      // Step 1: Submit enrichment request
      const response = await fetch('https://api.dropcontact.io/batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Access-Token': this.apiKey
        },
        body: JSON.stringify(requestBody)
      })

      if (!response.ok) {
        console.error('Dropcontact API error:', response.statusText)
        return null
      }

      const result: DropcontactResponse = await response.json()

      if (!result.success || !result.request_id) {
        console.error('Dropcontact request failed:', result.error)
        return null
      }

      // Step 2: Fetch the results (polling)
      // In production, you might want to implement webhook callbacks
      await this.sleep(2000) // Wait 2 seconds

      const resultResponse = await fetch(
        `https://api.dropcontact.io/batch/${result.request_id}`,
        {
          headers: {
            'X-Access-Token': this.apiKey
          }
        }
      )

      if (!resultResponse.ok) {
        console.error('Failed to fetch Dropcontact results')
        return null
      }

      const resultData = await resultResponse.json()

      if (resultData.data && resultData.data.length > 0) {
        const enrichedData = resultData.data[0]
        return {
          email: enrichedData.email,
          phone: enrichedData.phone,
          website: enrichedData.website,
          company: enrichedData.company,
          siren: enrichedData.siren,
          linkedin: enrichedData.linkedin,
          qualification: enrichedData.qualification
        }
      }

      return null
    } catch (error) {
      console.error('Error enriching company with Dropcontact:', error)
      return null
    }
  }

  async enrichCompanies(
    companies: Array<{
      companyName: string
      siren?: string
      website?: string
    }>,
    maxCredits: number = 200
  ): Promise<Array<DropcontactResult | null>> {
    const results: Array<DropcontactResult | null> = []
    let creditsUsed = 0

    for (const company of companies) {
      if (creditsUsed >= maxCredits) {
        console.log(`Reached credit cap of ${maxCredits}`)
        break
      }

      const result = await this.enrichCompany(company)
      results.push(result)
      creditsUsed++

      // Rate limiting
      await this.sleep(500)
    }

    return results
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

export const dropcontactService = new DropcontactService()
