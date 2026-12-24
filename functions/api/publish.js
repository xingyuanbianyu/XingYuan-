export async function onRequest(context) {
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  if (context.request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  if (context.request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: cors });
  }

  try {
    const { title, content } = await context.request.json();
    const t = String(title || '').trim();
    const c = String(content || '').trim();

    if (!t || !c) {
      return Response.json({ error: '标题和正文不能为空' }, { status: 400, headers: cors });
    }

    await context.env.DB
      .prepare("INSERT INTO posts (title, content, created_at) VALUES (?, ?, datetime('now'))")
      .bind(t, c)
      .run();

    return Response.json({ ok: true }, { headers: cors });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500, headers: cors });
  }
}