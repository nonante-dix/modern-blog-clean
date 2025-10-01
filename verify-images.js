const fs = require('fs');
const path = require('path');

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
  console.error('⚠️ Missing images found:');
  missingImages.forEach(({ post, image }) => {
    console.error(`- ${image} in ${post}`);
  });
  process.exit(1);
} else {
  console.log('✅ All images are present!');
}
