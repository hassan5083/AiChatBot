/** @type {import('next').NextConfig} */
const config = {
  output: 'standalone',
  serverExternalPackages: ['duckdb'],
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Tell webpack to ignore native node modules entirely
      config.externals = [
        ...(Array.isArray(config.externals) ? config.externals : []),
        'duckdb',
        '@mapbox/node-pre-gyp',
      ]
    }

    // Ignore HTML files from node_modules (node-pre-gyp ships one)
    config.module.rules.push({
      test: /\.html$/,
      include: /node_modules/,
      use: 'ignore-loader',
    })

    config.resolve.fallback = { ...config.resolve.fallback, fs: false }
    return config
  },
}

module.exports = config
