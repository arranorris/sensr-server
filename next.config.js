/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  experimental: {
    serverActions: {
      allowedOrigins: ['*']
    }
  },
  env: {
    DATABASE_URL: process.env.DATABASE_URL,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
    INSEE_CLIENT_ID: process.env.INSEE_CLIENT_ID,
    INSEE_CLIENT_SECRET: process.env.INSEE_CLIENT_SECRET,
    DROPCONTACT_API_KEY: process.env.DROPCONTACT_API_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    EMAIL_REPLY: process.env.EMAIL_REPLY,
    DAILY_CREDIT_CAP: process.env.DAILY_CREDIT_CAP
  }
}

module.exports = nextConfig
