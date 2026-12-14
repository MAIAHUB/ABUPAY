import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'MegaPay — e-wallet for migrant workers',
  description: 'Salary wallet and cross-border remittance for migrant workers in Malaysia. Operated under a BNM e-money licence.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#1A1A19',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('megapay-theme')==='night')document.documentElement.dataset.theme='night'}catch{}" }} />
      </head>
      <body className="min-h-screen bg-brand-bg antialiased">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3500,
            style: { background: '#fff', color: '#31312F', border: '1px solid #E5E7EB', borderRadius: '12px' },
          }}
        />
      </body>
    </html>
  )
}
