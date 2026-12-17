// edge-functions/admin/logout.js

import { getSessionToken, buildSessionCookie } from '../_middleware';
import { resolveRuntimeEnv } from '../lib/storage-adapter';

export async function onRequest(context) {
  const { request } = context;
  const env = resolveRuntimeEnv(context.env);

  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const token = getSessionToken(request);
  if (token) {
    await env.NAV_AUTH.delete(`session_${token}`);
    await env.NAV_AUTH.delete(`csrf_${token}`);
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: '/admin',
      'Set-Cookie': buildSessionCookie('', { maxAge: 0 }),
    },
  });
}
