import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const postsDir = path.join(__dirname, 'src', 'content', 'blog');
const publicDir = path.join(__dirname, 'public');
const defaultImage = '/images/default-image.webp';

function fileExistsByWebPath(webPath) {
  if (!webPath || typeof webPath !== 'string') return false;
  // normalize double prefixes like /images//images/...
  let normalized = webPath.replace(/\/images\/+/g, '/images/');
  const full = path.join(publicDir, normalized);
  return fs.existsSync(full);
}

function ensureDefaultExists() {
  const target = path.join(publicDir, 'images', 'default-image.webp');
  if (!fs.existsSync(path.dirname(target))) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
  }
  if (!fs.existsSync(target)) {
    // 1x1 transparent webp (base64)
    const b64 = 'UklGRiIAAABXRUJQVlA4IBAAAADQAgCdASoQABAAPm0mk0mkmkAAA=';
    fs.writeFileSync(target, Buffer.from(b64, 'base64'));
  }
}

function cleanFrontmatterAndBody(filePath) {
  let raw = fs.readFileSync(filePath, 'utf-8');

  // Split frontmatter and body
  if (!raw.startsWith('---')) {
    // No frontmatter; just clean body images
    const cleanedBody = cleanBodyImages(raw);
    if (cleanedBody !== raw) fs.writeFileSync(filePath, cleanedBody);
    return;
  }
  const endIdx = raw.indexOf('\n---', 3);
  if (endIdx === -1) return; // malformed

  const fm = raw.slice(3, endIdx).trim();
  let body = raw.slice(endIdx + 4); // skip leading '\n---\n'

  // Normalize paths like /images//images/
  let newFm = fm.replace(/\/images\/+/g, '/images/');

  // Handle heroImage
  // Matches: heroImage: "..." or heroImage: ... (till EOL)
  const heroRe = /^\s*heroImage:\s*("?)([^"\n]+)\1\s*$/m;
  const m = newFm.match(heroRe);
  if (m) {
    const origPath = m[2].trim();
    const normalized = origPath.replace(/\/images\/+/g, '/images/');
    let replacement;
    if (fileExistsByWebPath(normalized)) {
      replacement = `heroImage: ${normalized}`;
    } else if (fileExistsByWebPath(defaultImage)) {
      replacement = `heroImage: ${defaultImage}`;
    } else {
      // remove the line entirely
      newFm = newFm.replace(heroRe, '').replace(/\n{2,}/g, '\n');
    }
    if (replacement) {
      newFm = newFm.replace(heroRe, replacement);
    }
  }

  // Clean inline markdown images in body
  const newBody = cleanBodyImages(body);

  const rebuilt = `---\n${newFm.trim()}\n---\n${newBody}`;
  if (rebuilt !== raw) {
    fs.writeFileSync(filePath, rebuilt);
  }
}

function cleanBodyImages(body) {
  // Normalize double /images//images/
  let updated = body.replace(/\/images\/+/g, '/images/');

  // Replace or remove markdown images that are missing
  // Pattern: ![alt](/images/....)
  updated = updated.replace(/!\[[^\]]*\]\((\/images\/[^)]+)\)/g, (all, webPath) => {
    if (fileExistsByWebPath(webPath)) return all; // keep
    // if default exists, point to it; else remove
    if (fileExistsByWebPath(defaultImage)) {
      return all.replace(webPath, defaultImage);
    }
    return '';
  });
  return updated;
}

function run() {
  ensureDefaultExists();
  const files = fs.readdirSync(postsDir).filter(f => f.endsWith('.md'));
  files.forEach(f => cleanFrontmatterAndBody(path.join(postsDir, f)));
  console.log(`Cleaned ${files.length} markdown files for missing images.`);
}

run();
