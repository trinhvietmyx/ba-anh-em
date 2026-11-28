const configuredOrigin = process.env.BAE_API_ORIGIN?.trim();

if (!configuredOrigin) {
  throw new Error('Đặt BAE_API_ORIGIN trỏ đến FastAPI qua HTTPS.');
}

const api = new URL(configuredOrigin);
if (
  api.protocol !== 'https:' ||
  api.origin !== configuredOrigin.replace(/\/$/, '')
) {
  throw new Error('BAE_API_ORIGIN phải là origin HTTPS, không kèm đường dẫn.');
}

export const config = {
  framework: 'vite',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  rewrites: [
    { source: '/api/v1/:path*', destination: api.origin + '/api/v1/:path*' },
    {
      source: '/((?!api/|assets/|images/|favicon).*)',
      destination: '/index.html',
    },
  ],
};
