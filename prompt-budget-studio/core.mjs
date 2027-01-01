// Prompt Budget Studio: deterministic, local-only, review-before-removal.
export const MAX_BYTES = 524288;
const bytes = s => new TextEncoder().encode(s).length;
function assertText(text) {
  if (typeof text !== "string") throw new TypeError("Prompt must be text.");
  if (bytes(text) > MAX_BYTES) throw new RangeError("Use a prompt up to 512 KiB.");
}
const lines = text => {
  const out = []; let offset = 0;
  for (const line of text.match(/[^\r\n]*(?:\r\n|\r|\n|$)/g) || []) {
    if (!line) continue;
    const body = line.replace(/(?:\r\n|\r|\n)$/, "");
    out.push({start:offset,end:offset+line.length,body});
    offset += line.length;
  }
  return out;
};
function plainProse(block) {
  // Structural and code-like paragraphs are deliberately not candidates.
  return block.length >= 24 && block.split(/\r\n|\r|\n/).every(line =>
    /^\p{L}/u.test(line) && !/[<>{}`]/.test(line) &&
    !/^(?:[a-zA-Z]\)|[a-zA-Z]\.\s|NOTE:|IMPORTANT:|SYSTEM:|USER:|ASSISTANT:)/.test(line));
}
export function scan(text) {
  assertText(text);
  const ls = lines(text), seen = new Map(), candidates = [];
  let begin = null, end = 0, guarded = false, fence = null, protectedBlocks = 0;
  let omitted = 0;
  function finish() {
    if (begin === null) return;
    const chunk = text.slice(begin,end).replace(/(?:\r\n|\r|\n)$/, "");
    if (guarded || !plainProse(chunk)) protectedBlocks++;
    else {
      const previous = seen.get(chunk);
      if (previous !== undefined) {
        if (candidates.length < 200) candidates.push({
          id: candidates.length+1, start:begin,end, first:previous,
          text:chunk, removedChars:Array.from(text.slice(begin,end)).length,
          line: ls.findIndex(x=>x.start===begin)+1
        });
        else omitted++;
      } else seen.set(chunk, begin);
    }
    begin = null; guarded = false;
  }
  for (const l of ls) {
    const marker=l.body.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker && marker[1][0]===fence.char && marker[1].length>=fence.length && !marker[2].trim()) {
        fence=null; protectedBlocks++;
      }
      continue;
    }
    if (marker) {
      finish(); fence={char:marker[1][0],length:marker[1].length}; continue;
    }
    if (!l.body.trim()) {finish(); continue;}
    if (begin===null) begin=l.start;
    end=l.end;
    if (/^\s|^[-*+#>|\d]|^\[|^\$|^!|^:/.test(l.body)) guarded=true;
  }
  finish();
  if (fence) protectedBlocks++;
  return {candidates,protectedBlocks,omitted};
}
export function applySelection(text, ids) {
  const {candidates}=scan(text);
  if (!Array.isArray(ids) || ids.some(id=>!Number.isInteger(id))) throw new TypeError("Select candidate IDs.");
  const selected=new Set(ids);
  if ([...selected].some(id=>!candidates.some(c=>c.id===id))) throw new RangeError("Unknown candidate; scan again.");
  let out="", at=0;
  for(const c of candidates) if(selected.has(c.id)) {
    out+=text.slice(at,c.start); at=c.end;
  }
  return out+text.slice(at);
}
export function stats(text, ratio=4) {
  assertText(text);
  if (!Number.isFinite(ratio)||ratio<0.5||ratio>20) throw new RangeError("Characters per token must be 0.5–20.");
  const characters=Array.from(text).length;
  return {characters,bytes:bytes(text),estimatedTokens:Math.ceil(characters/ratio)};
}
export function budget(text,{ratio=4,context=128000,reserve=4096,rate=0}={}) {
  if(!Number.isSafeInteger(context)||context<=0||!Number.isSafeInteger(reserve)||reserve<0||reserve>=context)
    throw new RangeError("Reserve must be smaller than the positive context window.");
  if(!Number.isFinite(rate)||rate<0||rate>1000000) throw new RangeError("Enter a valid nonnegative input price.");
  const s=stats(text,ratio);
  return {...s,remaining:context-reserve-s.estimatedTokens,estimatedInputCost:s.estimatedTokens*rate/1000000};
}
