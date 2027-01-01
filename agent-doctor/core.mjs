export const MAX_BYTES=1048576;
export const MAX_LINES=20000;
// All messages and evidence labels are fixed strings; no raw log values leave the analyser.
export const RULES=[
{key:"quota",title:"Quota or billing limit",priority:"Check first",hint:"Check the provider's usage and billing limits. A retry alone may not restore quota.",status:[],words:/\b(?:insufficient_quota|quota exceeded|exceeded your current quota|billing hard limit|billing_hard_limit_reached)\b/i},
{key:"auth",title:"Authentication failure",priority:"Check first",hint:"Verify the intended credential is active and loaded in the correct environment. Do not paste keys into a ticket.",status:[401],words:/\b(?:invalid_api_key|authentication_error|invalid api key|missing api key|unauthorized)\b/i},
{key:"permission",title:"Access or permission denied",priority:"Check first",hint:"Check project, model and tool permissions against the intended account. Do not bypass access restrictions.",status:[403],words:/\b(?:permission_denied|permission denied|forbidden|access denied)\b/i},
{key:"context",title:"Context length limit",priority:"Adjust input",hint:"Reduce prompt/history or split the task. Check the actual model context and reserved output.",status:[],words:/\b(?:context_length_exceeded|maximum context length|context window exceeded|prompt is too long|input too long)\b/i},
{key:"rate",title:"Rate limit or 429 response",priority:"Check limit",hint:"Check whether the provider reported rate limiting or exhausted quota. If rate-limited, respect Retry-After when present and use bounded backoff with jitter; retry writes only when safe.",status:[429],words:/\b(?:rate_limit_exceeded|rate limit exceeded|too many requests|rate limit reached)\b/i},
{key:"validation",title:"Invalid request or tool arguments",priority:"Check inputs",hint:"Validate tool arguments, required fields and supported parameters against the current schema before retrying.",status:[400,422],words:/\b(?:invalid_request_error|invalid arguments|invalid tool arguments|schema validation failed|validation error|unprocessable entity|bad request)\b/i},
{key:"parse",title:"JSON or response parsing failure",priority:"Check inputs",hint:"Inspect the expected output schema and parse boundary. Validate JSON before passing it to downstream tools.",status:[],words:/\b(?:jsondecodeerror|json parse error|invalid json|unexpected token in json|failed to parse json|malformed json)\b/i},
{key:"resource",title:"Resource or model not found",priority:"Check inputs",hint:"Verify the exact resource/model identifier, endpoint and permissions. A 404 may not reveal whether a resource exists.",status:[404],words:/\b(?:model_not_found|model not found|resource_not_found|resource not found)\b/i},
{key:"timeout",title:"Timeout or unknown outcome",priority:"Check outcome",hint:"Inspect the last completed operation and reconcile whether it already succeeded. Increase timeouts only after understanding the bottleneck.",status:[408,504],words:/\b(?:etimedout|timed out|timeout_error|request timeout|gateway timeout|deadline exceeded)\b/i},
{key:"network",title:"Network or connectivity issue",priority:"Check connectivity",hint:"Check authorized network access, DNS and endpoint health. Never weaken TLS or security controls to make a request pass.",status:[],words:/\b(?:econnreset|econnrefused|enotfound|eai_again|network error|connection refused|dns lookup failed|certificate verify failed)\b/i},
{key:"server",title:"Upstream service error",priority:"Check provider",hint:"Check provider status and request logs. For safe operations, use limited backoff; reconcile uncertain writes before retrying.",status:[500,502,503],words:/\b(?:service_unavailable|service unavailable|bad gateway|internal server error|server_error)\b/i},
{key:"conflict",title:"Conflict or duplicate operation",priority:"Check outcome",hint:"Inspect the conflicting resource and idempotency key. Reconcile existing records before retrying or creating a duplicate.",status:[409],words:/\b(?:idempotency_conflict|duplicate key|conflict error)\b/i},
{key:"loop",title:"Agent step or recursion limit",priority:"Check control flow",hint:"Review stop conditions, repeated tools and the last successful step. Do not simply increase the loop limit.",status:[],words:/\b(?:graphrecursionerror|recursion limit exceeded|max iterations reached|max steps reached|maximum iterations reached)\b/i}
];
const own=(o,k)=>o && typeof o==="object" && Object.hasOwn(o,k)?o[k]:undefined;
function str(v){return typeof v==="string"?v:"";}
function status(v){if(typeof v==="number" && Number.isInteger(v) && v>=100&&v<=599)return v;if(typeof v==="string"&&/^[1-5]\d{2}$/.test(v))return Number(v);return null;}
function classifyLine(line) {
 const trimmed=line.trim();
 let statuses=new Set(),message="",errorSignal=false,malformed=false,structured=false;
 if(trimmed.startsWith("{")){
  let obj;
  try {obj=JSON.parse(trimmed);structured=!!obj&&typeof obj==="object"&&!Array.isArray(obj);}catch{malformed=true;}
  if(structured){
   const err=own(obj,"error"),resp=own(obj,"response"),http=own(obj,"http");
   for(const value of [own(obj,"status"),own(obj,"statusCode"),own(obj,"status_code"),own(err,"status"),own(err,"statusCode"),own(resp,"status"),own(http,"status")]){
     const s=status(value);if(s!==null)statuses.add(s);
   }
   const level=str(own(obj,"level")??own(obj,"severity")).toLowerCase();
   errorSignal=["error","fatal","critical","exception","warn","warning"].includes(level)||!!err||[...statuses].some(s=>s>=400);
   // An INFO/DEBUG log's payload or message can contain quoted user input: do not inspect unless it has explicit error evidence.
   if(["info","debug","trace"].includes(level)&&![...statuses].some(s=>s>=400)&&!err)return {keys:[],errorSignal:false,malformed};
   message=[own(obj,"message"),own(obj,"msg"),own(obj,"code"),own(obj,"error_code"),own(err,"message"),own(err,"code"),own(err,"type"),typeof err==="string"?err:""].map(str).filter(Boolean).join("\n");
  }
 }
 if(!structured){
  // Plain log text is inherently ambiguous. Only match labelled HTTP/status codes, not arbitrary numbers or IDs.
  for(const match of trimmed.matchAll(/\b(?:HTTP(?:\/\d(?:\.\d)?)?\s+|status(?:[_ ]?code)?\s*[:=]\s*|response\s+status\s*[:=]?\s*)([1-5]\d{2})\b/gi)){
    statuses.add(Number(match[1]));
  }
  if(/(?:^|\s|\[)(?:INFO|DEBUG|TRACE)(?:\s|:|\])/i.test(trimmed) && !/(?:\bERROR\b|\bFATAL\b)/i.test(trimmed) && ![...statuses].some(s=>s>=400))return {keys:[],errorSignal:false,malformed};
  message=trimmed;
  errorSignal=/\b(?:ERROR|FATAL|CRITICAL|EXCEPTION|WARN(?:ING)?)\b/i.test(trimmed)||[...statuses].some(s=>s>=400);
 }
 const found=RULES.filter(r=>r.status.some(s=>statuses.has(s))||r.words.test(message)).map(r=>r.key);
 // Specific explicit signals take precedence over ambiguous status families.
 if(found.includes("quota")&&found.includes("rate")) found.splice(found.indexOf("rate"),1);
 if(found.includes("context")&&found.includes("validation")&&!/\b(?:invalid arguments|schema validation failed|invalid tool arguments)\b/i.test(message))found.splice(found.indexOf("validation"),1);
 return {keys:found,errorSignal,malformed};
}
export function analyse(text){
 if(typeof text!=="string")throw TypeError("Log input must be text.");
 if(new TextEncoder().encode(text).length>MAX_BYTES)throw RangeError("Use logs up to 1 MiB.");
 const lines=text.split(/\r\n|\n|\r/);
 if(lines.length>MAX_LINES)throw RangeError("Use at most 20,000 lines.");
 const map=new Map();let inspected=0,matched=0,unknown=0,malformed=0,unknownLines=[];
 lines.forEach((line,i)=>{
   if(!line.trim())return;inspected++;
   const r=classifyLine(line);
   if(r.malformed)malformed++;
   if(r.keys.length){matched++;for(const key of r.keys){const row=map.get(key)??{key,count:0,lines:[]};row.count++;if(row.lines.length<8)row.lines.push(i+1);map.set(key,row);}}
   else if(r.errorSignal||r.malformed){unknown++;if(unknownLines.length<8)unknownLines.push(i+1);}
 });
 return {version:1,inspected,matched,unknown,ignored:inspected-matched-unknown,malformed,unknownLines,
   findings:RULES.filter(rule=>map.has(rule.key)).map(rule=>({...map.get(rule.key),title:rule.title,priority:rule.priority,hint:rule.hint}))};
}
export function report(text){
 const r=analyse(text);
 return ["# Agent Doctor — log triage","", "Inspected non-empty lines: "+r.inspected,"Lines with recognized signals: "+r.matched,"Unclassified/error-like lines: "+r.unknown,"Other lines: "+r.ignored,"Malformed JSON-looking lines: "+r.malformed,"",
 ...r.findings.flatMap(f=>["## "+f.title,"- Signal occurrences: "+f.count,"- Sample line numbers: "+f.lines.join(", "),"- Suggested next check: "+f.hint,""]),
 ...(r.unknown?["## Unclassified lines","Review sample line numbers locally: "+r.unknownLines.join(", "),""]:[]),
 "Signals are heuristic, not confirmed root causes. Counts may overlap across categories. No raw log text or identifiers are included. Review before sharing."].join("\n")+"\n";
}
