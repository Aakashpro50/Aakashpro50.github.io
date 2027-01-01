#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {scan,applySelection,stats} from './core.mjs';
const args=process.argv.slice(2);
try {
  if(!args.length||args.length>2||(args.length===2&&!/^--remove=\d+(?:,\d+)*$/.test(args[1]))) {
    throw Error('Usage: node cli.mjs prompt.txt [--remove=1,2]\nWithout --remove, lists candidates and metrics as JSON. With --remove, writes reviewed text only.');
  }
  const source=readFileSync(args[0],'utf8');
  if(args[1]) process.stdout.write(applySelection(source,args[1].slice(9).split(',').map(Number)));
  else process.stdout.write(JSON.stringify({...stats(source),...scan(source)},null,2)+'\n');
}catch(e){console.error(e.message);process.exitCode=2;}
