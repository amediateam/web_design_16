import fs from 'node:fs';
import {defineConfig,mergeConfig} from 'vite';
import baseline from './vite.config.js';
const css=fs.readFileSync(new URL('./experiments/v182/fallback.css',import.meta.url),'utf8');
export default defineConfig(mergeConfig(baseline,{build:{outDir:'dist-v182',emptyOutDir:true},preview:{port:4174,strictPort:true},plugins:[{name:'v182-isolated-fallback',apply:'build',transformIndexHtml:{order:'post',handler(){return [{tag:'style',attrs:{id:'v182-fallback-candidate'},children:css,injectTo:'head'}]}}}]}));
