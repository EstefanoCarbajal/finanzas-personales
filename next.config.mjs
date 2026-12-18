/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [{
      source: '/:path*',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noimageindex' }],
    }];
  },
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
