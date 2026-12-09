/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  experimental: {
    // Under webpack, avoids shipping the whole Once UI package on every route.
    // (No effect under Turbopack, which already tree-shakes it.)
    optimizePackageImports: ["@once-ui-system/core"],
  },
}

module.exports = nextConfig 