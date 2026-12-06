import { spawn } from 'node:child_process';
const port=9333;
const ch=spawn('google-chrome',['--headless=new','--disable-gpu','--no-sandbox',`--remote-debugging-port=${port}`,'--window-size=1920,1080','--user-data-dir=/tmp/claude-1000/-home-nikhil-butani-buildday-WeFive/51e96aa4-7f3d-4726-828e-4e7c663a26a8/scratchpad/prof','about:blank'],{stdio:'ignore'});
await new Promise(r=>setTimeout(r,1500));
const tabs=await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0; const pend={}; const errs=[];
ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend[m.id]){pend[m.id](m);delete pend[m.id];}
 if(m.method==='Runtime.exceptionThrown') errs.push('EXC '+JSON.stringify(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text));
 if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type)) errs.push('CON '+m.params.args.map(a=>a.value||a.description).join(' '));
 if(m.method==='Log.entryAdded') errs.push('LOG '+m.params.entry.text);};
const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}));});
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:'file:///home/nikhil-butani/buildday-WeFive/index.html?seed=42'});
await new Promise(r=>setTimeout(r,1500));
const ev=async(x)=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true}); return r.result.result?.value ?? r.result.exceptionDetails?.exception?.description;};
const shot=async(f)=>{const r=await send('Page.captureScreenshot',{format:'png'}); (await import('node:fs')).writeFileSync(f,Buffer.from(r.result.data,'base64'));};
await shot('s0_title.png');
const script=process.argv[2]? (await import('node:fs')).readFileSync(process.argv[2],'utf8'):'';
console.log(await ev(script));
await shot('s1.png');
const s2=process.argv[3]? (await import('node:fs')).readFileSync(process.argv[3],'utf8'):'';
if(s2){ await new Promise(r=>setTimeout(r,1200)); console.log(await ev(s2)); await shot('s2.png'); }
console.log('ERRORS:',errs.length?errs.join('\n'):'none');
ch.kill(); process.exit(0);
