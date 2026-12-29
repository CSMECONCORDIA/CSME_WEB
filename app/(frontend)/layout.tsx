import React from 'react'
import Script from 'next/script'
import './styles.css'
import { Header } from './components/Header'
import { Footer } from './components/Footer'

// Loaded with a <link>: Next 16's bundler (Turbopack) drops remote @imports from styles.css.
const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap'

export const metadata = {
  title: 'CSME Concordia | Canadian Society for Mechanical Engineering',
  description: 'The Canadian Society for Mechanical Engineering at Concordia University. Connecting students, fostering innovation, and building the next generation of mechanical engineers.',
  keywords: ['CSME', 'Concordia University', 'Mechanical Engineering', 'Student Club', 'Engineering Society'],
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props
  const themeScript = `
    (() => {
      try {
        const stored = localStorage.getItem('theme')
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        const useDark = stored ? stored === 'dark' : prefersDark
        const root = document.documentElement
        root.classList.toggle('dark', useDark)
        root.style.colorScheme = useDark ? 'dark' : 'light'
      } catch (err) {}
    })()
  `

  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        {/* React moves this into <head> */}
        <link rel="stylesheet" href={FONTS_URL} precedence="default" />
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Noise texture overlay for subtle grain effect */}
        <div className="noise-overlay" />

        <Header />

        <main className="flex-1">
          {children}
        </main>

        <Footer />
      </body>
    </html>
  )
}
