export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  return Response.redirect(new URL(`/inv/${slug}/index.html`, req.url), 302)
}
