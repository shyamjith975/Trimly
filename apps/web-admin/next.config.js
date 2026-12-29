/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/admin',
  transpilePackages: ['@trimly/design-tokens', '@trimly/shared-types'],
};
module.exports = nextConfig;
