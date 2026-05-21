import { Geist } from 'next/font/google'
import './globals.css'
import Link from 'next/link'

const geist = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

export const metadata = {
  title: 'Stoa',
  description: 'A daily Stoicism practice companion.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased font-[family-name:var(--font-geist-sans)]">
        <nav className="border-b border-stone-200 bg-white px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-2xl items-center justify-between">
            <Link href="/" className="text-lg font-semibold tracking-tight text-stone-900">
              Stoa
            </Link>
            <Link href="/concepts" className="text-sm text-stone-500 hover:text-stone-800 transition-colors">
              Concepts
            </Link>
          </div>
        </nav>
        {children}
      </body>
    </html>
  )
}
