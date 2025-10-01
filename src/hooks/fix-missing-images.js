import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const postsDir = path.join(__dirname, '..', 'content', 'blog');
const publicDir = path.join(__dirname, '..', '..', 'public');
const defaultImage = '/images/default-image.png';

function fixMissingImages() {
  const markdownFiles = fs.readdirSync(postsDir)
    .filter(file => file.endsWith('.md'));

  markdownFiles.forEach(file => {
    const filePath = path.join(postsDir, file);
    let content = fs.readFileSync(filePath, 'utf-8');
    
    // Trouver toutes les références d'images
    const imageRegex = /!\[.*?\]\((\/images\/.*?)\)/g;
    let match;
    let hasChanges = false;
    
    while ((match = imageRegex.exec(content)) !== null) {
      const imagePath = match[1];
      const fullPath = path.join(publicDir, imagePath);
      
      if (!fs.existsSync(fullPath)) {
        content = content.replace(imagePath, defaultImage);
        hasChanges = true;
      }
    }
    
    if (hasChanges) {
      fs.writeFileSync(filePath, content);
      console.log(`Fixed missing images in ${file}`);
    }
  });
}

// Exécuter au démarrage
fixMissingImages();

// Exporter pour les tests
export default fixMissingImages;
