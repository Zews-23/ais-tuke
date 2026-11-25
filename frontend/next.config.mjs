/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    unoptimized: true,
  },
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL || 'http://backend:8000'

    return [
      { source: '/openapi.json', destination: `${backendUrl}/openapi.json` },
      { source: '/docs', destination: `${backendUrl}/docs` },
      { source: '/docs/:path*', destination: `${backendUrl}/docs/:path*` },
      { source: '/api/:path*', destination: `${backendUrl}/api/:path*` },
    ]
  },
}

export default nextConfig
