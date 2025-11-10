import { Resend } from 'resend'

interface Company {
  name: string
  siren: string
  nafCode: string
  nafLabel?: string | null
  city?: string | null
  creationDate: Date
  email?: string | null
  phone?: string | null
  website?: string | null
}

export class EmailService {
  private resend: Resend

  constructor() {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) {
      throw new Error('RESEND_API_KEY not configured')
    }
    this.resend = new Resend(apiKey)
  }

  async sendDailyReport(params: {
    to: string
    subscriptionName: string
    companies: Company[]
    inseeCount: number
    enrichedCount: number
  }): Promise<boolean> {
    try {
      const { to, subscriptionName, companies, inseeCount, enrichedCount } = params

      const emailFrom = process.env.EMAIL_FROM || 'noreply@sensr.app'
      const emailReply = process.env.EMAIL_REPLY || 'support@sensr.app'

      const html = this.generateReportHTML({
        subscriptionName,
        companies,
        inseeCount,
        enrichedCount
      })

      const csv = this.generateCSV(companies)

      const result = await this.resend.emails.send({
        from: emailFrom,
        to,
        replyTo: emailReply,
        subject: `Rapport quotidien - ${subscriptionName} (${companies.length} nouvelles entreprises)`,
        html,
        attachments: [
          {
            filename: `rapport-${new Date().toISOString().split('T')[0]}.csv`,
            content: Buffer.from(csv, 'utf-8')
          }
        ]
      })

      if (result.error) {
        console.error('Failed to send email:', result.error)
        return false
      }

      return true
    } catch (error) {
      console.error('Error sending email:', error)
      return false
    }
  }

  private generateReportHTML(params: {
    subscriptionName: string
    companies: Company[]
    inseeCount: number
    enrichedCount: number
  }): string {
    const { subscriptionName, companies, inseeCount, enrichedCount } = params

    const companiesHTML = companies
      .map(
        company => `
      <tr style="border-bottom: 1px solid #e5e7eb;">
        <td style="padding: 12px; font-size: 14px;">${company.name}</td>
        <td style="padding: 12px; font-size: 14px;">${company.siren}</td>
        <td style="padding: 12px; font-size: 14px;">${company.nafCode}</td>
        <td style="padding: 12px; font-size: 14px;">${company.city || '-'}</td>
        <td style="padding: 12px; font-size: 14px;">${company.email || '-'}</td>
        <td style="padding: 12px; font-size: 14px;">${company.website || '-'}</td>
        <td style="padding: 12px; font-size: 14px;">${company.creationDate.toLocaleDateString('fr-FR')}</td>
      </tr>
    `
      )
      .join('')

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rapport quotidien - ${subscriptionName}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f9fafb; margin: 0; padding: 20px;">
  <div style="max-width: 800px; margin: 0 auto; background-color: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
    <div style="padding: 32px; border-bottom: 1px solid #e5e7eb;">
      <h1 style="margin: 0; font-size: 24px; font-weight: bold; color: #111827;">Rapport quotidien</h1>
      <p style="margin: 8px 0 0 0; font-size: 16px; color: #6b7280;">${subscriptionName}</p>
    </div>

    <div style="padding: 32px;">
      <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 24px;">
        <div style="background-color: #eff6ff; padding: 16px; border-radius: 8px;">
          <p style="margin: 0; font-size: 14px; color: #1e40af; font-weight: 500;">Entreprises détectées</p>
          <p style="margin: 8px 0 0 0; font-size: 32px; font-weight: bold; color: #1e3a8a;">${inseeCount}</p>
        </div>
        <div style="background-color: #f0fdf4; padding: 16px; border-radius: 8px;">
          <p style="margin: 0; font-size: 14px; color: #15803d; font-weight: 500;">Données enrichies</p>
          <p style="margin: 8px 0 0 0; font-size: 32px; font-weight: bold; color: #166534;">${enrichedCount}</p>
        </div>
      </div>

      <h2 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 600; color: #111827;">Nouvelles entreprises</h2>

      ${
        companies.length > 0
          ? `
      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <thead>
            <tr style="background-color: #f9fafb; border-bottom: 2px solid #e5e7eb;">
              <th style="padding: 12px; text-align: left; font-weight: 600; color: #374151;">Nom</th>
              <th style="padding: 12px; text-align: left; font-weight: 600; color: #374151;">SIREN</th>
              <th style="padding: 12px; text-align: left; font-weight: 600; color: #374151;">APE</th>
              <th style="padding: 12px; text-align: left; font-weight: 600; color: #374151;">Ville</th>
              <th style="padding: 12px; text-align: left; font-weight: 600; color: #374151;">Email</th>
              <th style="padding: 12px; text-align: left; font-weight: 600; color: #374151;">Site</th>
              <th style="padding: 12px; text-align: left; font-weight: 600; color: #374151;">Création</th>
            </tr>
          </thead>
          <tbody>
            ${companiesHTML}
          </tbody>
        </table>
      </div>
      `
          : `
      <p style="padding: 32px; text-align: center; color: #6b7280;">Aucune nouvelle entreprise détectée aujourd'hui.</p>
      `
      }
    </div>

    <div style="padding: 24px 32px; background-color: #f9fafb; border-top: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
      <p style="margin: 0; font-size: 14px; color: #6b7280;">
        Ce rapport a été généré automatiquement le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}.
      </p>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: #6b7280;">
        Consultez votre fichier CSV en pièce jointe pour plus de détails.
      </p>
    </div>
  </div>
</body>
</html>
    `
  }

  private generateCSV(companies: Company[]): string {
    const headers = [
      'Nom',
      'SIREN',
      'Code APE',
      'Libellé APE',
      'Ville',
      'Date création',
      'Email',
      'Téléphone',
      'Site web'
    ]

    const rows = companies.map(company => [
      company.name,
      company.siren,
      company.nafCode,
      company.nafLabel || '',
      company.city || '',
      company.creationDate.toLocaleDateString('fr-FR'),
      company.email || '',
      company.phone || '',
      company.website || ''
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    return csvContent
  }
}

export const emailService = new EmailService()
