import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Image Comparison Tool',
  description: 'Compare cropped and original images',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}