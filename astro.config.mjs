// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwind from '@astrojs/tailwind';
import cloudflare from '@astrojs/cloudflare';
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	site: process.env.SITE_URL || 'https://example.com',
	integrations: [mdx(), sitemap(), tailwind()],
	output: 'hybrid', // Support des API routes + pages statiques
	adapter: cloudflare({
		imageService: 'passthrough',
		routes: {
			exclude: [
				'/images/*',
				'/_astro/*',
				'/fonts/*'
			],
			include: [
				'/admin/*',
				'/api/*'
			]
		},
		platformProxy: {
			enabled: true
		}
	}),
	server: {
		host: true,
		headers: {
			'Access-Control-Allow-Origin': '*',
			'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
			'Access-Control-Allow-Headers': 'Content-Type, Authorization',
		},
	},
});
