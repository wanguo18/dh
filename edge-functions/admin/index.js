// edge-functions/admin/index.js

import { buildSessionCookie, isAdminAuthenticated, getSessionToken } from '../_middleware';
import { resolveRuntimeEnv } from '../lib/storage-adapter';

// GET: 显示管理页面或重定向到登录
export async function onRequestGet(context) {
  const { request } = context;
  const env = resolveRuntimeEnv(context.env);

  if (!(await isAdminAuthenticated(request, env))) {
    return new Response(null, {
      status: 302,
      headers: {
        'Location': '/admin/login',
      },
    });
  }

  const sessionToken = getSessionToken(request);

  // 尝试从静态资源读取 HTML 文件
  try {
    const url = new URL(request.url);
    url.pathname = '/admin/index.html';

    const response = env.ASSETS && typeof env.ASSETS.fetch === 'function'
      ? await env.ASSETS.fetch(url)
      : await fetch(url.toString());

    if (response.ok) {
      const csrfToken = await env.NAV_AUTH.get(`csrf_${sessionToken}`);
      if (csrfToken) {
        let html = await response.text();
        html = html.replace('</head>', `<meta name="csrf-token" content="${csrfToken}">\n</head>`);
        const headers = new Headers(response.headers);
        headers.set('Cache-Control', 'no-store');
        headers.delete('Content-Length');
        headers.delete('ETag');
        headers.delete('Content-Encoding');
        headers.delete('Access-Control-Allow-Origin');
        return new Response(html, { headers });
      }

      return new Response(null, {
        status: 302,
        headers: {
          'Location': `/admin/login?error=${encodeURIComponent('登录状态已过期，请重新登录')}`,
          'Set-Cookie': buildSessionCookie('', { maxAge: 0 }),
          'Cache-Control': 'no-store',
        },
      });
    } else {
      console.error('Failed to load admin HTML:', response.status);
      return new Response('管理页面加载失败', { status: 500 });
    }
  } catch (e) {
    console.error('Error loading admin page:', e);
    return new Response('管理页面加载失败: ' + e.message, { status: 500 });
  }
}
