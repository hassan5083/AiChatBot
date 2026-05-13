import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Analytics Chat',
  description: 'Chat-native BI tool powered by Claude & GPT-4o',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="overflow-hidden">{children}</body>
    </html>
  )
}
