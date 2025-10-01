#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'fs';

console.log('🔧 Correction des routes Cloudflare pour LightCMS...');

try {
  const routesPath = './dist/_routes.json';
  const routes = JSON.parse(readFileSync(routesPath, 'utf8'));

  // Supprimer /admin/* et /api/* de la liste exclude
  const originalExclude = routes.exclude;
  routes.exclude = routes.exclude.filter(route =>
    !route.startsWith('/admin') && !route.startsWith('/api')
  );

  const removed = originalExclude.length - routes.exclude.length;

  writeFileSync(routesPath, JSON.stringify(routes, null, 2));

  console.log(`✅ Routes corrigées: ${removed} routes admin/api retirées de exclude`);
  console.log('📍 /admin/* et /api/* seront maintenant gérées par le worker Astro');

} catch (error) {
  console.error('❌ Erreur lors de la correction des routes:', error.message);
  process.exit(1);
}