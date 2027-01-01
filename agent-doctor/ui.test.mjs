// A minimal DOM harness exercises actual bundled script wiring.
// This is not a browser rendering or accessibility test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const script=html.split('<script type="module">')[1].split('</script>')[0];
function harness(){
 const nodes=new Map();let clipboard="",download=null;
 class E{
  constructor(tag){this.tagName=tag;this.value="";this.textContent="";this.children=[];this.disabled=false;this.events={};}
  append(...e){this.children.push(...e);}
  replaceChildren(...e){this.children=e;}
  addEventListener(key,callback){this.events[key]=callback;}
  focus(){this.focused=true;}
  click(){return this.onclick?.();}
  get allText(){return this.textContent+" "+this.children.map(x=>x.allText).join(" ");}
 }
 for(const m of html.matchAll(/id="([^"]+)"/g))nodes.set(m[1],new E(m[1]));
 runInNewContext(script,{document:{getElementById:id=>nodes.get(id),createElement:tag=>new E(tag)},TextEncoder,Blob,URL:{createObjectURL(b){download=b;return'blob:test'},revokeObjectURL(){}},navigator:{clipboard:{async writeText(x){clipboard=x;}}},setTimeout:()=>0});
 return {nodes, get clipboard(){return clipboard},get download(){return download}};
}
test('initial example renders six recognized signal lines',()=>{const h=harness();assert.equal(h.nodes.get("matched").textContent,"6");assert.match(h.nodes.get("findings").allText,/Authentication failure/);assert.equal(h.nodes.get("unknown").textContent,"1");});
test('changing input invalidates prior results and export',()=>{const h=harness(),n=h.nodes;n.get("input").value="ERROR HTTP 403";n.get("input").events.input();assert.equal(n.get("copy").disabled,true);assert.equal(n.get("findings").children.length,0);n.get("run").click();assert.match(n.get("findings").allText,/Access or permission denied/);assert.equal(n.get("copy").disabled,false);});
test('copy generates report without raw input',async()=>{const h=harness(),n=h.nodes;n.get("input").value="HTTP 401 SECRET-UI-TEST";n.get("run").click();await n.get("copy").click();assert.match(h.clipboard,/Authentication failure/);assert.ok(!h.clipboard.includes("SECRET-UI-TEST"));});
test('download uses report blob not log input',async()=>{const h=harness(),n=h.nodes;n.get("input").value="HTTP 503 SECRET-DOWNLOAD";n.get("run").click();n.get("download").click();const text=await h.download.text();assert.match(text,/Upstream service error/);assert.ok(!text.includes("SECRET-DOWNLOAD"));});
test('clear removes text and disables exports',()=>{const h=harness(),n=h.nodes;n.get("clear").click();assert.equal(n.get("input").value,"");assert.equal(n.get("download").disabled,true);});
test('oversized input fails closed',()=>{const h=harness(),n=h.nodes;n.get("input").value="x".repeat(1048577);n.get("run").click();assert.match(n.get("error").textContent,/1 MiB/);assert.equal(n.get("copy").disabled,true);});
test('empty log never implies healthy run',()=>{const h=harness(),n=h.nodes;n.get("input").value="";n.get("run").click();assert.match(n.get("state").textContent,/Paste/);assert.equal(n.get("download").disabled,true);});
