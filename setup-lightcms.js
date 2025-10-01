#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { randomBytes } from 'crypto';

const REPO_NAME = 'modern-blog-clean';

function runCommand(command, description) {
  console.log(`🔄 ${description}...`);
  try {
    execSync(command, { stdio: 'inherit' });
    console.log(`✅ ${description} terminé`);
  } catch (error) {
    console.error(`❌ Erreur lors de ${description}:`, error.message);
    process.exit(1);
  }
}

function generateEnvFile(githubUsername) {
  console.log('🔄 Génération du fichier .env...');

  const sessionSecret = randomBytes(32).toString('hex');
  const envContent = `# Configuration LightCMS
GITHUB_TOKEN=ghp_your_github_personal_access_token
GITHUB_REPO=${githubUsername}/${REPO_NAME}
GITHUB_BRANCH=master
CONTENT_MODE=commit
CONTENT_PATH=src/content/blog

# Session & Sécurité
SESSION_SECRET=${sessionSecret}

# Site Configuration
SITE_URL=https://${REPO_NAME}.pages.dev

# Cloudflare R2 pour les médias (optionnel)
# R2_ACCESS_KEY_ID=your_r2_access_key
# R2_SECRET_ACCESS_KEY=your_r2_secret_key
# R2_BUCKET_NAME=blog-assets
# R2_PUBLIC_URL=https://assets.votre-domaine.com
# CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
`;

  writeFileSync('.env', envContent);
  console.log('✅ Fichier .env créé');
}

async function setupLightCMS() {
  console.log('🚀 Configuration du Blog avec LightCMS...\n');

  // 1. Vérifier les arguments
  const username = process.argv[2];
  if (!username) {
    console.log('\n❌ Usage: node setup-lightcms.js <github-username>');
    console.log('Exemple: node setup-lightcms.js mohammed');
    process.exit(1);
  }

  // 2. Vérifier si Git est initialisé
  try {
    execSync('git status', { stdio: 'ignore' });
  } catch {
    runCommand('git init', 'Initialisation du repository Git');
  }

  // 3. Générer le fichier .env
  generateEnvFile(username);

  // 4. Installation des dépendances
  if (!existsSync('node_modules')) {
    runCommand('npm install', 'Installation des dépendances');
  }

  // 5. Configurer le remote GitHub
  const repoUrl = `https://github.com/${username}/${REPO_NAME}.git`;
  try {
    execSync('git remote get-url origin', { stdio: 'ignore' });
    console.log('✅ Remote origin déjà configuré');
  } catch {
    runCommand(`git remote add origin ${repoUrl}`, 'Configuration du remote GitHub');
  }

  // 6. Staging et commit
  runCommand('git add .', 'Ajout des fichiers');

  try {
    runCommand('git commit -m "🚀 Configuration LightCMS intégrée"', 'Commit initial');
  } catch {
    console.log('ℹ️  Aucun changement à committer');
  }

  // 7. Push vers GitHub
  runCommand('git branch -M master', 'Configuration de la branche master');
  runCommand('git push -u origin master', 'Push vers GitHub');

  console.log('\n🎉 Configuration LightCMS terminée !');
  console.log('\n📋 Prochaines étapes:');
  console.log('1. 🔑 Créez un GitHub Personal Access Token:');
  console.log('   - https://github.com/settings/tokens');
  console.log('   - Permissions: repo (full control)');
  console.log('   - Mettez à jour GITHUB_TOKEN dans .env');
  console.log('\n2. 🌐 Déployez sur Cloudflare Pages:');
  console.log('   - https://pages.cloudflare.com');
  console.log('   - Build command: npm run build');
  console.log('   - Output directory: dist');
  console.log('   - Ajoutez les variables d\'environnement depuis .env');
  console.log('\n3. 🎯 Test:');
  console.log('   - npm run dev');
  console.log('   - Admin: http://localhost:4321/admin');
  console.log('\n🔗 Repos:');
  console.log(`   - Blog: https://github.com/${username}/${REPO_NAME}`);
  console.log(`   - Admin: https://github.com/nonante-dix/lightcms-admin`);
}

setupLightCMS().catch(console.error);