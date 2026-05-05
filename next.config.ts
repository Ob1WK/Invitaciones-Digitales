import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      // /inv/naza-gaby  →  public/invitaciones/naza-gaby/index.html
      {
        source: '/inv/:slug',
        destination: '/invitaciones/:slug/index.html',
      },
      // /inv/naza-gaby/regalos  →  public/invitaciones/naza-gaby/regalos/index.html
      {
        source: '/inv/:slug/regalos',
        destination: '/invitaciones/:slug/regalos/index.html',
      },
    ]
  },
};

export default nextConfig;
