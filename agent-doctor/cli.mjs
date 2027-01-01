import {readFileSync} from 'node:fs';
import {analyse, report} from './core.mjs';
const args=process.argv.slice(2);
try {
 if(!args.length||args.length>2||(args.length===2&&args[1]!=="--json"))throw Error("Usage: node cli.mjs logs.txt [--json]");
 const s=readFileSync(args[0],"utf8");
 process.stdout.write(args[1]?JSON.stringify(analyse(s),null,2)+"\n":report(s));
}catch(e){console.error(e.message);process.exitCode=2;}
