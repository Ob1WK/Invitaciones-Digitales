/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
    
    return [
      // 1. Mapear la raíz de la invitación al index.html en Supabase Storage
      {
        source: '/inv/:slug',
        destination: `${supabaseUrl}/storage/v1/object/public/invitaciones/:slug/index.html`,
      },
      // 2. Mapear todos los archivos (css, js, imágenes) a su carpeta en Supabase Storage
      {
        source: '/inv/:slug/:path*',
        destination: `${supabaseUrl}/storage/v1/object/public/invitaciones/:slug/:path*`,
      },
    ];
  },
};

export default nextConfig;
