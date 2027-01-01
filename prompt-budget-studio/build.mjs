import {readFileSync,writeFileSync} from 'node:fs';
const core=readFileSync(new URL('./core.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
const template=readFileSync(new URL('./index.template.html',import.meta.url),'utf8');
if(!template.includes('// CORE'))throw Error('Missing core marker');
if(/<\/script/i.test(core))throw Error('Unsafe inline script terminator');
writeFileSync(new URL('./index.html',import.meta.url),template.replace('// CORE',()=>core));
