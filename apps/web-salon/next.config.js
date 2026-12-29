/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/salon',
  transpilePackages: ['@trimly/design-tokens', '@trimly/shared-types'],
};
module.exports = nextConfig;
