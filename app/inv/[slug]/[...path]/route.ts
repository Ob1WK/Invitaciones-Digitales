export async function GET(req: Request, { params }: { params: Promise<{ slug: string; path: string[] }> }) {
  const { slug, path } = await params
  if (path.join('/') === 'index.html') return Response.redirect(new URL('/inv/' + encodeURIComponent(slug), req.url), 302)
  return new Response('Archivo no encontrado', { status: 404 })
}
