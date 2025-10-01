import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const postsDir = path.join(__dirname, 'src', 'content', 'blog');
const publicDir = path.join(__dirname, 'public');

// Trouver tous les fichiers Markdown
const markdownFiles = fs.readdirSync(postsDir)
  .filter(file => file.endsWith('.md'));

let missingImages = [];

markdownFiles.forEach(file => {
  const content = fs.readFileSync(path.join(postsDir, file), 'utf-8');
  
  // Trouver toutes les références d'images
  const imageRegex = /!\[.*?\]\((\/images\/.*?)\)/g;
  let match;
  
  while ((match = imageRegex.exec(content)) !== null) {
    const imagePath = match[1];
    const fullPath = path.join(publicDir, imagePath);
    
    if (!fs.existsSync(fullPath)) {
      missingImages.push({
        post: file,
        image: imagePath,
        fullPath
      });
    }
  }
});

if (missingImages.length > 0) {
  console.warn('⚠️ Missing images found (non-blocking):');
  missingImages.forEach(({ post, image }) => {
    console.warn(`- ${image} in ${post}`);
  });
  console.warn('You can add these images later.');
} else {
  console.log('✅ All images are present!');
}
