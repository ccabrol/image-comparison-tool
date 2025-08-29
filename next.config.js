/** @type {import('next').NextConfig} */
const nextConfig = {
  // Configuration pour Vercel
  images: {
    unoptimized: true, // Désactive l'optimisation Next.js pour éviter les conflits avec Sharp
  },
  // Support des API routes serverless - Nouvelle syntaxe Next.js 15
  serverExternalPackages: ['sharp']
}

module.exports = nextConfig