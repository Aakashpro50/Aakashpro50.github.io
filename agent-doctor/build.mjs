import {readFileSync,writeFileSync} from 'node:fs';
const core=readFileSync(new URL('./core.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
const template=readFileSync(new URL('./app.template.html',import.meta.url),'utf8');
if(!template.includes('// CORE')||/<\/script/i.test(core))throw Error('Invalid inline source');
writeFileSync(new URL('./index.html',import.meta.url),template.replace('// CORE',()=>core));
