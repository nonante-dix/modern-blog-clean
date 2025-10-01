import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ locals }) => {
  try {
    const cfEnv = (locals as any)?.runtime?.env as Record<string, string> | undefined;
    const repo = cfEnv?.GITHUB_REPO || import.meta.env.GITHUB_REPO;
    const branch = cfEnv?.GITHUB_BRANCH || import.meta.env.GITHUB_BRANCH || 'main';
    const hasToken = !!(cfEnv?.GITHUB_TOKEN || import.meta.env.GITHUB_TOKEN);

    return new Response(
      JSON.stringify({
        success: true,
        github: {
          repo: repo || null,
          branch,
          token: hasToken ? 'present' : 'missing',
          configured: !!repo && hasToken,
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ success: false, error: 'env_check_failed' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
