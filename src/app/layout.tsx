import type { Metadata } from 'next'
import Script from 'next/script'
import { Outfit, JetBrains_Mono } from 'next/font/google'
import { Toaster } from 'sonner'
import './globals.css'

const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
})

const jetbrains = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '500'],
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dentod.com'),
  title: {
    default: 'DentoD — Modern Dental Clinic Software',
    template: '%s | DentoD',
  },
  description:
    'Cloud-based dental practice management software. Branded portals, online booking, dental charting, billing. The #1 OpenDental & Dentrix alternative.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${outfit.variable} ${jetbrains.variable} h-full`}>
      <head>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-09R3N8B64K"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-09R3N8B64K');
          `}
        </Script>
      </head>
      <body className="min-h-full font-[family-name:var(--font-outfit)] antialiased">
        {children}
        <Toaster
          richColors
          position="top-right"
          toastOptions={{
            style: {
              fontFamily: 'var(--font-outfit)',
            },
          }}
        />
      </body>
    </html>
  )
}
