// Runs every Python example and exercise solution in the browser's Python and compares with the recorded output.
// Needs a Pyodide release unpacked in the folder named by PYODIDE. Usage: PYODIDE=/path/to/pyodide node tests/python.js [track/]
// Small differences are expected: integer types, version numbers, and round-off in ill-conditioned examples.
const http=require("http"),fs=require("fs"),path=require("path"),{chromium}=require("playwright");const R=path.join(__dirname,"..")+"/",PY=path.resolve(process.env.PYODIDE||"pyodide")+"/";
const {parse}=require(R+"src/md.js"),O=require(R+"content/outputs.json"),T=require(R+"src/tracks.js");
const only=process.argv[2]||"",J=[];
for(const id of T.flatMap(t=>t.lessons.map(s=>t.id+"/"+s)).concat("extra/compare")){if(!id.startsWith(only))continue;const L=parse(fs.readFileSync(R+"content/"+id+".md","utf8"),{root:"",lesson:id,outputs:O});
 const html=L.html;for(const r of L.runs)if(r.lang==="python"&&!r.opts.check)J.push({id,k:"block",code:r.code,exp:(O[r.id]||{}).out||"",keys:Object.keys(r).join()});
 for(const c of L.challenges)if(c.lang==="python")J.push({id,k:"ch "+c.id,code:(Array.isArray(c.solution)?c.solution.join("\n"):c.solution)+"\n"+(c.test||""),exp:c.expect||(O["ch:"+c.id]||{}).out||""});}
console.log(J.length,"programs",J[0]&&J[0].keys);
const srv=http.createServer((q,s)=>{const u=q.url.split("?")[0],f=u.startsWith("/py/")?PY+u.slice(4):R+u.slice(1);fs.readFile(f,(e,d)=>{const x=path.extname(f);s.writeHead(e?404:200,{"content-type":{".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".wasm":"application/wasm",".json":"application/json"}[x]||"application/octet-stream"});s.end(d||"");});});
srv.listen(0,async()=>{const base="http://localhost:"+srv.address().port+"/",b=await chromium.launch();let i=0,bad=0;const slow=[];
 await Promise.all([0,1,2,3].map(async()=>{const c=await b.newContext();await c.addInitScript(u=>{window.PYODIDE_URL=u+"py/"},base);const p=await c.newPage();await p.goto(base+"playground.html");
  while(i<J.length){const j=J[i++],t=Date.now();const r=await p.evaluate(([code])=>new Promise(res=>{const o=document.createElement("div"),bt=document.createElement("button");bt.textContent="x";document.body.append(bt,o);const to=setTimeout(()=>{bt._stop&&bt._stop();res({t:"",e:"timeout"})},90000);Run.go(bt,o,"python",code,"",(text,e)=>{clearTimeout(to);res({t:text,e,img:o.querySelectorAll("img").length})})}),[j.code]);
   const nm=s=>s.trim().split(/\s+/),a=nm(r.t),e=nm(j.exp),same=a.length===e.length&&a.every((x,k)=>x===e[k]||Math.abs(parseFloat(x.replace(/[^\d.eE+-]/g,""))-parseFloat(e[k].replace(/[^\d.eE+-]/g,"")))<=2e-2*Math.max(1e-6,Math.abs(parseFloat(e[k].replace(/[^\d.eE+-]/g,"")))));
   const s=(Date.now()-t)/1000;if(s>15)slow.push(j.id+" "+s.toFixed(0)+"s");if(r.e||!same){bad++;console.log((r.e?"ERR ":"DIFF ")+j.id+" "+j.k+" | "+(r.e?String(r.e).slice(-300):"\n got "+r.t.slice(0,300)+"\n exp "+j.exp.slice(0,300)))}}}));
 console.log(bad,"differ; slow:",slow.join(", "));await b.close();srv.close();process.exit()});
