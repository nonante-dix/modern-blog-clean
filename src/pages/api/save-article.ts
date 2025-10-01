import type { APIRoute } from 'astro';

async function toBase64Utf8(str: string): Promise<string> {
  try {
    // @ts-ignore
    return btoa(unescape(encodeURIComponent(str)));
  } catch {
    const buf = (globalThis as any).Buffer?.from(str, 'utf8');
    return buf ? buf.toString('base64') : '';
  }
}

async function gh(url: string, init: RequestInit) {
  const res = await fetch(url, init);
  let body: any = null; try { body = await res.json(); } catch {}
  return { ok: res.ok, status: res.status, body };
}

async function getBranchSha(owner: string, repo: string, token: string, branch: string) {
  return gh(`https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(branch)}`, {
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/vnd.github+json' }
  });
}

async function createBranch(owner: string, repo: string, token: string, fromSha: string, newBranch: string) {
  return gh(`https://api.github.com/repos/${owner}/${repo}/git/refs`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: `refs/heads/${newBranch}`, sha: fromSha })
  });
}

async function createPR(owner: string, repo: string, token: string, base: string, head: string, title: string, bodyText: string) {
  return gh(`https://api.github.com/repos/${owner}/${repo}/pulls`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, head, base, body: bodyText })
  });
}

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const cfEnv = (locals as any)?.runtime?.env as Record<string, string> | undefined;
    const githubToken = cfEnv?.GITHUB_TOKEN || import.meta.env.GITHUB_TOKEN;
    const githubRepo = cfEnv?.GITHUB_REPO || import.meta.env.GITHUB_REPO; // owner/repo
    const githubBranch = cfEnv?.GITHUB_BRANCH || import.meta.env.GITHUB_BRANCH || 'main';
    const contentMode = (cfEnv?.CONTENT_MODE || import.meta.env.CONTENT_MODE || 'pr').toLowerCase();

    if (!githubToken || !githubRepo) {
      return new Response(JSON.stringify({ error: 'GitHub non configuré' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }

    const raw = await request.text();
    let payload: any = {};
    try { payload = JSON.parse(raw || '{}'); } catch {
      return new Response(JSON.stringify({ error: 'JSON invalide' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const slug = payload?.slug as string | undefined;
    const content = payload?.content as string | undefined;
    const isNew = !!payload?.isNew;

    if (!slug || !content) {
      return new Response(JSON.stringify({ error: 'Données manquantes' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const [owner, repo] = (githubRepo as string).split('/');
    const repoFilePath = `src/content/blog/${slug}.md`;

    // Try direct write (branch depends on CONTENT_MODE)
    const directBranch = contentMode === 'commit' ? (cfEnv?.CONTENT_BRANCH || import.meta.env.CONTENT_BRANCH || 'content') : githubBranch;
    const direct = await gh(`https://api.github.com/repos/${owner}/${repo}/contents/${repoFilePath}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${githubToken}`,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: `${isNew ? 'feat' : 'chore'}(content): ${isNew ? 'add' : 'update'} blog post ${slug}`,
        content: await toBase64Utf8(content),
        branch: directBranch,
        committer: { name: 'LightCMS', email: 'cms@alaoui.blog' },
        author: { name: 'LightCMS', email: 'cms@alaoui.blog' }
      })
    });

    if (direct.ok) {
      const commitSha = direct.body?.commit?.sha;
      const commitUrl = direct.body?.commit?.html_url || (commitSha ? `https://github.com/${owner}/${repo}/commit/${commitSha}` : undefined);
      const fileHtmlUrl = direct.body?.content?.html_url || `https://github.com/${owner}/${repo}/blob/${directBranch}/${repoFilePath}`;
      return new Response(JSON.stringify({ success: true, action: isNew ? 'created' : 'updated', commitUrl, fileHtmlUrl }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    // If PR mode or direct failed due to protection, create PR branch and open PR
    const baseRef = await getBranchSha(owner, repo, githubToken, githubBranch);
    if (!baseRef.ok) {
      return new Response(JSON.stringify({ error: 'fetch-base-sha-failed', status: baseRef.status, details: baseRef.body }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
    const baseSha = baseRef.body?.object?.sha as string;
    let tempBranch = `content/${slug}-${Date.now()}`;
    let created = await createBranch(owner, repo, githubToken, baseSha, tempBranch);
    if (!created.ok) {
      tempBranch = `content/${slug}-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
      created = await createBranch(owner, repo, githubToken, baseSha, tempBranch);
      if (!created.ok) {
        return new Response(JSON.stringify({ error: 'create-branch-failed', status: created.status, details: created.body }), { status: 500, headers: { 'Content-Type': 'application/json' } });
      }
    }

    const tmpPut = await gh(`https://api.github.com/repos/${owner}/${repo}/contents/${repoFilePath}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${githubToken}`,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: `${isNew ? 'feat' : 'chore'}(content): ${isNew ? 'add' : 'update'} blog post ${slug}`,
        content: await toBase64Utf8(content),
        branch: tempBranch,
        committer: { name: 'LightCMS', email: 'cms@alaoui.blog' },
        author: { name: 'LightCMS', email: 'cms@alaoui.blog' }
      })
    });
    if (!tmpPut.ok) {
      return new Response(JSON.stringify({ error: 'commit-temp-branch-failed', status: tmpPut.status, details: tmpPut.body }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }

    const pr = await createPR(owner, repo, githubToken, githubBranch, tempBranch, `${isNew ? 'Add' : 'Update'} blog post ${slug}`, 'PR créée automatiquement par LightCMS');
    if (!pr.ok) {
      return new Response(JSON.stringify({ error: 'open-pr-failed', status: pr.status, details: pr.body }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ success: true, action: 'pr_opened', prUrl: pr.body?.html_url }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: 'server_error', message: e?.message || 'Unknown error' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
};
