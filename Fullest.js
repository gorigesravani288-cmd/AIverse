const { JSDOM, VirtualConsole } = require('/home/claude/t/node_modules/jsdom'); const fs = require('fs');
const dir='/mnt/user-data/outputs/_work/fixed/';
let html = fs.readFileSync(dir+'index.html','utf8');
for (const f of ['stack.js','palette.js','workflows.js']) { const code=fs.readFileSync(dir+f,'utf8').split('</script>').join('<\\/script>'); html = html.replace(`<script src="${f}"></script>`, () => '<script>'+code+'</script>'); }
html = html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net[^>]*>\s*<\/script>/, () => '<script>window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){},signOut:async()=>{}},from:()=>({insert:async()=>({}),select:()=>({order:async()=>({data:[]})})}),rpc:async()=>({data:0})})};</script>');
const errors=[]; const vc=new VirtualConsole();
vc.on('jsdomError',e=>errors.push('jsdomError: '+(e.detail&&e.detail.message||e.message)));
const dom = new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',virtualConsole:vc,
 beforeParse(w){ w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')}; w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')}; w.Element.prototype.scrollIntoView=function(){}; w.scrollTo=()=>{}; w.fetch=async()=>({ok:false,json:async()=>({})}); }});
const w=dom.window, d=w.document; let fails=0;
const ok=(c,m)=>{ if(!c) fails++; console.log((c?'PASS ':'FAIL ')+m); };
setTimeout(()=>{
  const n=s=>d.querySelectorAll(s).length;
  const T=w.eval('TOOLS'), C=w.eval('CATEGORIES');
  console.log('TOOLS:',T.length,'| CATEGORIES:',C.length);
  ok(T.length===514,'514 tools: 122 original + 392 new');
  ok(new Set(T.map(t=>t.name.toLowerCase())).size===T.length,'no duplicate tool names');
  ok(['chatgpt','claude','gemini','midjourney','cursor','perplexity'].every(x=>T.some(t=>t.name.toLowerCase()===x)),'original core tools are back');
  ok(!T.some(t=>['tome','mem','relay.app','playht','flowise','tabnine','galileo ai','your tool name'].includes(t.name.toLowerCase())),'dead tools and the placeholder are gone');
  ok(n('#navList .nav-item')===8,'sidebar menu renders');
  ok(n('#catGrid .cat-card')===C.length,'category cards render ('+C.length+')');
  ok(C.every(c=>c.ico!=='🔧'),'every category has its own icon');
  ok(n('#toolsGrid .tool-card')===T.length,'tools grid renders all tools');
  ok(n('#workflowCardsGrid .wf-card')===16,'16 workflow cards');
  ok(n('#trendingScroll .trend-card')>0,'trending cards render');
  ok(n('#compareSelect1 option')>T.length-5,'compare dropdown lists the tools');
  ok(d.querySelector('#toolCount').textContent==='514','hero counter shows 514 (was stuck at 0)');
  ok(/Ctrl K|⌘K/.test(d.querySelector('.search-wrap .kbd').textContent) && !!d.getElementById('paletteBtn'),'command palette wired');
  ok(!!d.getElementById('wfGuideBtn'),'workflow guide button present');
  w.openWorkflowDetailModal(1);
  ok(n('#wfDetailModalBody .wf-detail-step')>=5,'a workflow opens with its steps');
  w.eval(`renderSubmissionsList([{id:1,tool_name:'<img src=x onerror=window.__pwn=1>',description:'<b>x</b>',website:'javascript:alert(1)',status:'pending',submitted_by_email:'a@b.c'}])`);
  const body=d.getElementById('reviewSubmissionsBody');
  ok(!body.querySelector('img')&&!body.querySelector('b')&&!body.querySelector('a[href^="javascript"]')&&!w.__pwn,'admin panel safe against injected HTML');
  ok(!/AI_API_KEY\s*=/.test(html),'no API key placeholder left');
  ok(errors.length===0, errors.length? 'JS errors: '+[...new Set(errors)].join(' | ') : 'no JavaScript errors while loading');
  console.log(fails? fails+' CHECK(S) FAILED':'ALL CHECKS PASSED'); process.exit(0);
},2800);
