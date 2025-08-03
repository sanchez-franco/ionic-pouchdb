/// <reference types="vitest" />

import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa'; // Import VitePWA

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [
		react(),
		legacy(),
		VitePWA({
			// Add PWA plugin configuration
			registerType: 'autoUpdate',
			includeAssets: ['favicon.ico'],
			manifest: {
				name: 'Rick & Morty Offline App',
				short_name: 'R&M Offline',
				description: 'Offline-first Rick & Morty character browser with PouchDB',
				theme_color: '#3880ff',
				background_color: '#ffffff',
				display: 'standalone',
				start_url: '/',
				icons: [
					{
						src: '/favicon.ico',
						sizes: 'any',
						type: 'image/x-icon',
					},
				],
			},
			devOptions: {
				enabled: true,
				type: 'module',
				navigateFallback: 'index.html',
			},
		}),
	],
	// Crucial for PouchDB/Node.js compatibility in browser environments
	define: {
		// Polyfill 'global' for libraries that expect Node.js globals
		global: 'window',
		// Define process.env.NODE_ENV, which some libraries might check
		'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development'),
	},
	resolve: {
		alias: {
			// Explicitly alias 'events' to its browser polyfill
			// Ensure you have `events` installed: `npm install events`
			events: 'events',
			// If you encounter 'Buffer is not defined' later, uncomment this:
			// 'buffer': 'buffer/'
		},
	},
	optimizeDeps: {
		// Ensure these dependencies are pre-bundled by Vite
		include: ['pouchdb', 'pouchdb-find', 'axios', 'events'],
	},
});
