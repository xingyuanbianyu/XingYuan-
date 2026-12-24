export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token',
    };

    // 预检请求
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);

    // 读取全部文章
    if (url.pathname === '/api/posts' && request.method === 'GET') {
      try {
        const { results } = await env.DB
          .prepare(
            "SELECT id, title, content, created_at FROM posts ORDER BY created_at DESC, id DESC"
          )
          .all();

        return Response.json(results, { headers: cors });
      } catch (e) {
        return Response.json(
          { error: '读取文章失败: ' + e.message },
          { status: 500, headers: cors }
        );
      }
    }

    // 发布文章
    if (url.pathname === '/api/posts' && request.method === 'POST') {
      try {
        // 如果你在 Worker 环境变量里设置了 ADMIN_TOKEN，就开启校验；没设置则不限
        if (env.ADMIN_TOKEN) {
          const auth = request.headers.get('Authorization') || '';
          const bearer = auth.replace(/^Bearer\s+/i, '').trim();
          const headerToken = (request.headers.get('X-Admin-Token') || '').trim();
          const token = headerToken || bearer;

          if (token !== env.ADMIN_TOKEN) {
            return Response.json(
              { error: '管理口令不正确' },
              { status: 401, headers: cors }
            );
          }
        }

        const body = await request.json();
        const title = String(body.title || '').trim();
        const content = String(body.content || '').trim();

        if (!title || !content) {
          return Response.json(
            { error: '标题和正文不能为空' },
            { status: 400, headers: cors }
          );
        }

        const result = await env.DB
          .prepare(
            "INSERT INTO posts (title, content, created_at) VALUES (?, ?, datetime('now'))"
          )
          .bind(title, content)
          .run();

        return Response.json(
          { ok: true, id: result.meta?.last_row_id },
          { headers: cors }
        );
      } catch (e) {
        return Response.json(
          { error: '发布失败: ' + e.message },
          { status: 500, headers: cors }
        );
      }
    }

    return new Response('Not Found', { status: 404, headers: cors });
  },
};