import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
// Production-only CSP: local assets are allowed; no API transport, external frames or forms.
// Dev HMR remains usable; production browser tests verify enforcement.
const offlineCsp={name:'offline-production-csp',apply:'build',transformIndexHtml:{order:'pre',handler(){return [{tag:'meta',attrs:{'http-equiv':'Content-Security-Policy',content:"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'"},injectTo:'head-prepend'}]}}};
export default defineConfig({plugins:[react(),offlineCsp],server:{host:'127.0.0.1'},preview:{host:'127.0.0.1'}});
