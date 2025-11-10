'use client'

import { Providers } from '@/app/providers'

export default function SubscriptionsLayout({
  children
}: {
  children: React.ReactNode
}) {
  return <Providers>{children}</Providers>
}
