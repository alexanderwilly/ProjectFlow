import type { NextConfig } from "next";

// Where /api/* is proxied to. Locally the Express dev server, in production the
// Supabase Edge Function. Proxying keeps the auth cookie first-party.
const apiProxyTarget = process.env.API_PROXY_TARGET || "http://localhost:8000/api";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // The API package lives at the repo root, so pin tracing to this app.
  outputFileTracingRoot: __dirname,
  // exceljs only runs in the browser (userTemplate.ts imports it on demand),
  // but the server render still bundles its Node entry, which pulls in
  // unzipper and its optional require('@aws-sdk/client-s3'). Loading it with
  // plain Node require on the server avoids bundling that.
  serverExternalPackages: ["exceljs"],
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiProxyTarget}/:path*`,
      },
    ];
  },
};

export default nextConfig;
