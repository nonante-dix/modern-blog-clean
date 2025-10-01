import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ghostExport = JSON.parse(fs.readFileSync(path.join(__dirname, 'ghost-export.json'), 'utf-8'));
const postsDir = path.join(__dirname, 'src', 'content', 'blog');

// Créer le dossier des posts s'il n'existe pas
if (!fs.existsSync(postsDir)) {
  fs.mkdirSync(postsDir, { recursive: true });
}

// Fonction pour nettoyer le slug
const cleanSlug = (str) => {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Convertir les posts Ghost
ghostExport.db[0].data.posts.forEach(post => {
  if (post.status !== 'published') return;
  
  const pubDate = new Date(post.published_at);
  const year = pubDate.getFullYear();
  const month = String(pubDate.getMonth() + 1).padStart(2, '0');
  const day = String(pubDate.getDate()).padStart(2, '0');
  
  const frontmatter = `---
` +
    `title: ${JSON.stringify(post.title)}
` +
    `slug: ${cleanSlug(post.slug)}
` +
    `pubDate: ${pubDate.toISOString()}
` +
    `description: ${JSON.stringify(post.excerpt || '')}
` +
    `heroImage: ${post.feature_image || ''}
` +
    `tags: ${JSON.stringify(post.tags?.map(tag => tag.name) || [])}
` +
    `author: ${post.primary_author?.name || 'Admin'}
` +
    `draft: false
` +
    `---

`;
  
  const content = frontmatter + post.html;
  
  const filename = `${year}-${month}-${day}-${cleanSlug(post.slug)}.md`;
  fs.writeFileSync(path.join(postsDir, filename), content);
});

console.log(`Successfully imported ${ghostExport.db[0].data.posts.length} posts from Ghost!`);
