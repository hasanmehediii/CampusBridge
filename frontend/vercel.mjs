const renderUrl = process.env.CAMPUSBRIDGE_API_URL?.trim();
let apiRewrites = [];

if (renderUrl) {
  const url = new URL(renderUrl);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/'
      || url.search || url.hash || url.port) {
    throw new Error('CAMPUSBRIDGE_API_URL must be an HTTPS origin without a path');
  }
  apiRewrites = [
    { source: '/api/:path*', destination: `${url.origin}/api/:path*` },
    { source: '/actuator/health', destination: `${url.origin}/actuator/health` },
  ];
}

export const config = {
  framework: 'vite',
  installCommand: 'npm ci',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  rewrites: [
    ...apiRewrites,
    { source: '/((?!api(?:/|$)|actuator(?:/|$)|assets(?:/|$)).*)', destination: '/index.html' },
  ],
};
