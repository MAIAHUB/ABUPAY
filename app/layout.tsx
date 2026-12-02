import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'AbuPay — e-wallet for migrant workers',
  description: 'Salary wallet and cross-border remittance for migrant workers in Malaysia. Operated under a BNM e-money licence.',
  icons: {
    icon: '/abupay-logo.png',
    apple: '/abupay-logo.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#061B5E',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-brand-bg antialiased">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3500,
            style: { background: '#fff', color: '#172B4A', border: '1px solid #E5E7EB', borderRadius: '12px' },
          }}
        />
      </body>
    </html>
  )
}
