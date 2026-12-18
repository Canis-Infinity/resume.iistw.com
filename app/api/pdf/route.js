import { readPdf } from '@/lib/pdf-store.mjs';
import { render } from '@/lib/render.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request) {
  const lang = new URL(request.url).searchParams.get('lang') || 'tw';
  if (!['tw', 'en'].includes(lang))
    return Response.json({ message: 'Invalid language' }, { status: 400 });
  try {
    const bytes = process.env.PDF_DIR
      ? await readPdf(process.env.PDF_DIR, lang)
      : await render(lang);
    return pdfResponse(bytes, lang);
  } catch {
    return Response.json(
      { message: 'PDF temporarily unavailable' },
      { status: 503, headers: { 'Retry-After': '30' } },
    );
  }
}
function pdfResponse(bytes, lang) {
  return new Response(bytes, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="resume-${lang}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
