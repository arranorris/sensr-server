// Service for INSEE Sirene API
// Documentation: https://api.insee.fr/catalogue/

interface InseeTokenResponse {
  access_token: string
  expires_in: number
  token_type: string
}

interface InseeCompany {
  siren: string
  siret?: string
  denominationUniteLegale?: string
  activitePrincipaleUniteLegale?: string
  dateCreationUniteLegale?: string
  denominationUsuelleEtablissement?: string
  activitePrincipaleEtablissement?: string
  libelleCommuneEtablissement?: string
  codeCommuneEtablissement?: string
  codePostalEtablissement?: string
  libelleCommuneEtablissement2?: string
  complementAdresseEtablissement?: string
  numeroVoieEtablissement?: string
  typeVoieEtablissement?: string
  libelleVoieEtablissement?: string
}

export class InseeService {
  private accessToken: string | null = null
  private tokenExpiry: number = 0

  private async getAccessToken(): Promise<string> {
    // Check if token is still valid
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken
    }

    const clientId = process.env.INSEE_CLIENT_ID
    const clientSecret = process.env.INSEE_CLIENT_SECRET

    if (!clientId || !clientSecret) {
      throw new Error('INSEE API credentials not configured')
    }

    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')

    const response = await fetch('https://api.insee.fr/token', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: 'grant_type=client_credentials'
    })

    if (!response.ok) {
      throw new Error(`Failed to get INSEE token: ${response.statusText}`)
    }

    const data: InseeTokenResponse = await response.json()
    this.accessToken = data.access_token
    // Set expiry to 5 minutes before actual expiry
    this.tokenExpiry = Date.now() + (data.expires_in - 300) * 1000

    return this.accessToken
  }

  async searchNewCompanies(params: {
    apeCodes?: string[]
    region?: string
    department?: string
    city?: string
    createdAfter: Date
    createdBefore?: Date
  }): Promise<InseeCompany[]> {
    const token = await this.getAccessToken()

    // Build query parameters
    const queryParts: string[] = []

    // Date range
    const afterDate = params.createdAfter.toISOString().split('T')[0]
    const beforeDate = params.createdBefore
      ? params.createdBefore.toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0]

    queryParts.push(`dateCreationUniteLegale:[${afterDate} TO ${beforeDate}]`)

    // APE codes (NAF)
    if (params.apeCodes && params.apeCodes.length > 0) {
      const apeQuery = params.apeCodes
        .map(code => `activitePrincipaleUniteLegale:${code}`)
        .join(' OR ')
      queryParts.push(`(${apeQuery})`)
    }

    // Geographic filters
    if (params.city) {
      queryParts.push(`libelleCommuneEtablissement:"${params.city}"`)
    } else if (params.department) {
      queryParts.push(`codeCommuneEtablissement:${params.department}*`)
    } else if (params.region) {
      // Region filtering may require additional logic based on department codes
      // For now, we'll keep it simple
    }

    const query = queryParts.join(' AND ')
    const url = `https://api.insee.fr/entreprises/sirene/V3.11/siret?q=${encodeURIComponent(query)}&nombre=1000`

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    })

    if (!response.ok) {
      throw new Error(`INSEE API error: ${response.statusText}`)
    }

    const data = await response.json()

    // Parse and return companies
    const companies: InseeCompany[] = []

    if (data.etablissements) {
      for (const etab of data.etablissements) {
        companies.push({
          siren: etab.siren,
          siret: etab.siret,
          denominationUniteLegale: etab.uniteLegale?.denominationUniteLegale,
          activitePrincipaleUniteLegale: etab.uniteLegale?.activitePrincipaleUniteLegale,
          dateCreationUniteLegale: etab.uniteLegale?.dateCreationUniteLegale,
          denominationUsuelleEtablissement: etab.periodesEtablissement?.[0]?.denominationUsuelleEtablissement,
          activitePrincipaleEtablissement: etab.periodesEtablissement?.[0]?.activitePrincipaleEtablissement,
          libelleCommuneEtablissement: etab.adresseEtablissement?.libelleCommuneEtablissement,
          codeCommuneEtablissement: etab.adresseEtablissement?.codeCommuneEtablissement,
          codePostalEtablissement: etab.adresseEtablissement?.codePostalEtablissement,
          numeroVoieEtablissement: etab.adresseEtablissement?.numeroVoieEtablissement,
          typeVoieEtablissement: etab.adresseEtablissement?.typeVoieEtablissement,
          libelleVoieEtablissement: etab.adresseEtablissement?.libelleVoieEtablissement
        })
      }
    }

    return companies
  }

  // Get NAF code label
  async getNafLabel(code: string): Promise<string | null> {
    try {
      const token = await this.getAccessToken()
      const response = await fetch(
        `https://api.insee.fr/metadonnees/V1/codes/nafr2/n5/${code}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
          }
        }
      )

      if (!response.ok) return null

      const data = await response.json()
      return data.intituleFr || null
    } catch (error) {
      console.error('Error fetching NAF label:', error)
      return null
    }
  }
}

export const inseeService = new InseeService()
