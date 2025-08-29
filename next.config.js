/** @type {import('next').NextConfig} */
const nextConfig = {
  // Configuration pour AWS Amplify
  trailingSlash: true,
  images: {
    unoptimized: true, // Désactive l'optimisation Next.js pour éviter les conflits avec Sharp
  },
  // Support des API routes serverless
  experimental: {
    serverComponentsExternalPackages: ['sharp']
  },
  // Configuration pour les builds statiques avec API routes
  output: 'standalone'
}

module.exports = nextConfig