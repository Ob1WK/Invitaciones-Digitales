export async function GET(req: Request, { params }: { params: Promise<{ slug: string; path: string[] }> }) {
  const { slug, path } = await params
  if (path.join('/') === 'index.html') return Response.redirect(new URL('/' + encodeURIComponent(slug), req.url), 301)
  return new Response('Archivo no encontrado', { status: 404 })
}
