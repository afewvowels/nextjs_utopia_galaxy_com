/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      // wiki.utopiagalaxy.com/anything -> utopiagalaxy.com/wiki/anything
      {
        source: "/:path*",
        has: [{ type: "host", value: "wiki.utopiagalaxy.com" }],
        destination: "https://utopiagalaxy.com/wiki/:path*",
        permanent: false,
      },
      // The wiki's front page lives at /wiki, not /wiki/index
      { source: "/wiki/index", destination: "/wiki", permanent: true },
    ];
  },
};

export default nextConfig;
