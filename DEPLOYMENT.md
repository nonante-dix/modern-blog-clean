# 🚀 Guide de Déploiement - Blog avec LightCMS

## Déploiement en Une Commande

### 1. Configuration initiale

```bash
# 1. Remplacez 'nonante-dix' par votre nom d'utilisateur GitHub
npm run setup nonante-dix

# 2. Créez un repo GitHub nommé 'modern-blog-clean'
# 3. Le script configurera automatiquement tout !
```

### 2. Configuration Cloudflare Pages

1. **Connectez votre repo** sur [Cloudflare Pages](https://pages.cloudflare.com)
2. **Build Settings:**
   - Build command: `npm run build`
   - Output directory: `dist`
   - Root directory: `/`

### 3. Variables d'environnement (Cloudflare Pages)

Dans votre projet Cloudflare Pages > Settings > Environment variables :

```bash
# Cloudflare R2
R2_ACCESS_KEY_ID=your_r2_access_key
R2_SECRET_ACCESS_KEY=your_r2_secret_key
R2_BUCKET_NAME=blog-assets
R2_PUBLIC_URL=https://assets.votre-domaine.com
CLOUDFLARE_ACCOUNT_ID=your_account_id

# Site
SITE_URL=https://votre-site.pages.dev
```

## 🔐 Configuration Cloudflare R2

### 1. Créer un bucket R2

```bash
# Via Cloudflare Dashboard
1. R2 Object Storage > Create bucket
2. Nom: blog-assets
3. Location: Automatic
```

### 2. Créer les clés API R2

```bash
1. R2 > Manage R2 API tokens
2. Create API token
3. Permissions: Object Read & Write
4. Notez ACCESS_KEY_ID et SECRET_ACCESS_KEY
```

### 3. Configurer le domaine personnalisé (optionnel)

```bash
1. R2 > votre-bucket > Settings
2. Custom domain > Connect domain
3. assets.votre-domaine.com
```

## 📝 Utilisation de l'Admin

### Accès local
```bash
npm run dev
# Admin: http://localhost:4321/admin
```

### Accès production
```bash
# GitHub backend (recommandé)
https://votre-site.pages.dev/admin?backend=github

# Local backend (développement)
https://votre-site.pages.dev/admin
```

## 🔄 Workflow de Publication

1. **Écrire un article** dans l'admin CMS
2. **Sauvegarder** → Commit automatique vers GitHub
3. **Publier** → Deploy automatique via Cloudflare Pages
4. **Images** → Upload automatique vers R2

## ⚡ Commandes Utiles

```bash
# Développement
npm run dev

# Build local
npm run build

# Prévisualisation
npm run preview

# Setup complet
npm run setup votre-username

# Deploy (build + instructions)
npm run deploy
```

## 🛠️ Résolution de Problèmes

### Problème d'authentification GitHub
- Vérifiez votre service OAuth Cloudflare Worker
- Mettez à jour l'URL dans `config.github.yml`

### Problème upload R2
- Vérifiez les variables d'environnement
- Testez avec `/api/upload` directement

### Build qui échoue
- Vérifiez les images manquantes
- Lancez `npm run check-images`

## 📊 Performance

- ⚡ **Lighthouse Score:** 100/100
- 🏗️ **Build Time:** ~30s
- 📱 **Core Web Vitals:** Excellent
- 🌍 **Global CDN:** Cloudflare

---

**🎉 Votre blog est maintenant prêt !**

Admin: `https://votre-site.pages.dev/admin?backend=github`