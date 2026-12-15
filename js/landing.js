(() => {
'use strict';
const $ = (q,el=document) => el.querySelector(q);
const all = (q,el=document) => Array.from(el.querySelectorAll(q));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const sleep = ms=>new Promise(resolve => setTimeout(resolve,reduced.matches?0:ms));
const easing='cubic-bezier(.22,1,.36,1)';
const menu=$('.menu'), nav=$('#nav');
function closeMenu(){menu.setAttribute('aria-expanded','false');nav.classList.remove('open')}
menu.onclick=()=>{
 const expanded = nav.classList.toggle('open');
 menu.setAttribute('aria-expanded', String(expanded));
 if(expanded) $('a',nav).focus();
};
nav.onclick=closeMenu;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){closeMenu();menu.focus()}});
if (location.protocol === 'http:' || location.protocol === 'https:') $('[data-origin]').textContent = location.origin;
const handleHash = () => {
 if(location.hash === '#migration' || location.hash === '#setup') $(location.hash).open = true;
};
addEventListener('hashchange',handleHash);
handleHash();
// ponytail: loops only while the diagram is on screen; stops in hidden tabs and with reduced motion.
const graphic=$('.schematic');
if(graphic){
 const pkg=$('.package',graphic);
 const ends=['translate(-415px,15px) scale(.43)','translate(351px,46px) scale(.43)'];
 const route=[ends[0],'translate(-247px,94px) scale(.62)','translate(-69px,10px) scale(.9)','translate(0,0) scale(1)','translate(69px,10px) scale(.9)','translate(247px,94px) scale(.62)',ends[1]];
 const live=()=>graphic.classList.contains('visible');
 let source=0,started=false,running=false;
 graphic.loop=async()=>{
  if(running||!live())return;
  running=true;
  await sleep(started?0:900);
  while(live()){
   if(!started)await pkg.animate([{opacity:1},{opacity:0}],{duration:150,easing}).finished;
   await pkg.animate((source?[...route].reverse():route).map((transform,i)=>({transform,opacity:i||started?1:0})),{duration:800,easing:'cubic-bezier(.45,0,.25,1)'}).finished;
   source=1-source;
   started=true;
   pkg.style.transform=ends[source];
   graphic.classList.toggle('return-trip',Boolean(source));
   $('.from span',graphic).textContent=source?'Empty slot':'Current host';
   $('.to span',graphic).textContent=source?'Current host':'Empty slot';
   await sleep(1600);
  }
  running=false;
 };
}
const choices=all('.choices button'),frames=all('.captures figure');
choices.forEach((button,i)=>button.onclick=()=>{
 choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 frames.forEach((item,j)=>{item.hidden=i!==j;item.classList.toggle('chosen',i===j)});
});
const rows=all('.sequence li');
let replay=0;
async function discover(){
 const seq=++replay;
 rows.forEach(r=>r.dataset.state='wait');
 for(const row of rows){
  if(seq!==replay)return;
  row.dataset.state='work';
  await sleep(430);
  if(seq!==replay)return;
  row.dataset.state='done';
 }
}
$('.replay').onclick=discover;
const motion=all('[data-animate]');
const visibility=()=>{motion.forEach(m=>m.classList.toggle('visible',!!m.inView&&!document.hidden&&!reduced.matches));graphic?.loop?.()};
const observe=new IntersectionObserver(entries=>{
 for(const e of entries){
  const el=e.target;el.inView=e.isIntersecting;
  if(el.inView&&!el.seen){
   el.seen=true;
   if(!reduced.matches){
    if(el.matches('.schematic')) el.classList.add('traced');
    if(el.matches('.replaybox')) discover();
    if(el.matches('.band .wrap')) el.classList.add('arrive');
   }
  }
 }
 visibility();
});
motion.concat(all('.band .wrap')).forEach(el=>observe.observe(el));
document.addEventListener('visibilitychange',visibility);
reduced.addEventListener('change',()=>{visibility();if(reduced.matches){replay++;rows.forEach(r=>r.dataset.state='done');pkgAnimations()}});
function pkgAnimations(){for(const animation of document.getAnimations())if(animation.playState==='running'&&animation.effect.getTiming().iterations!==Infinity)animation.finish()}

// Rack inventory and planning algorithm from the existing landing page.
const CAP = 32, IDLE = 93, PER_VCPU = 5.9;
const FLAVOR = { 1: ["m1.small", 2], 2: ["m1.medium", 4], 4: ["m1.large", 8], 8: ["m1.xlarge", 16] };
const START = [
  ["compute1", [["teaching-web-32", 8, "teaching"], ["research-db-07", 4, "research"], ["students-cf-15", 2, "students"], ["admin-ldap-01", 2, "admin"]]],
  ["compute2", [["research-gpu-04", 8, "research"], ["research-hpc-11", 8, "research"], ["build-ci-03", 4, "build"], ["students-cf-22", 2, "students"]]],
  ["compute3", [["teaching-lms-02", 8, "teaching"], ["students-jh-09", 4, "students"], ["build-ci-08", 4, "build"], ["admin-mon-02", 2, "admin"], ["students-cf-31", 1, "students"]]],
  ["compute4", [["research-ml-19", 8, "research"], ["teaching-web-33", 4, "teaching"], ["students-cf-40", 2, "students"]]],
  ["compute5", [["build-runner-12", 4, "build"], ["students-jh-14", 2, "students"], ["admin-dns-02", 1, "admin"]]],
  ["compute6", [["research-etl-05", 4, "research"], ["teaching-quiz-06", 2, "teaching"]]],
];
  // Consolidation as the twin does it: try to empty the least-loaded servers into the fullest ones that have room.
  function makePlan() {
    const at = new Map(hosts.flatMap((h) => h.vms.map((v) => [v, h])));
    const load = (m, h) => { let n = 0; for (const [v, x] of m) if (x === h) n += v.vcpu; return n; };
    const on = hosts.filter((h) => h.on), off = [];
    for (const src of [...on].sort((a, b) => load(at, a) - load(at, b))) {
      const trial = new Map(at);
      const targets = on.filter((h) => h !== src && !off.includes(h));
      const vms = [...at].filter(([, x]) => x === src).map(([v]) => v).sort((a, b) => b.vcpu - a.vcpu);
      let ok = true;
      for (const vm of vms) {
        const fit = targets.filter((t) => CAP - load(trial, t) >= vm.vcpu).sort((a, b) => load(trial, b) - load(trial, a))[0];
        if (!fit) { ok = false; break; }
        trial.set(vm, fit);
      }
      if (ok) { for (const [v, x] of trial) at.set(v, x); off.push(src); }
    }
    const moves = [...at].filter(([v, x]) => hostOf(v) !== x).map(([vm, to]) => ({ vm, to }));
    const after = on.filter((h) => !off.includes(h)).reduce((a, h) => a + IDLE + PER_VCPU * load(at, h), 0);
    return { moves, off, after };
  }

const fmt=w=>Math.round(w).toLocaleString('en');
const root=$('[data-rack]'), servers=$('.servers'), power=$('[data-power]'), count=$('[data-on]');
const plan=$('[data-plan]'), reset=$('[data-reset]'), cancel=$('[data-cancel]'), log=$('.demo-log'), tip=$('.tip');
const hint='Drag a VM to another host or select it to move.';
const initial=plan.innerHTML;
let hosts,selected,confirm,busy=false,current,frame;
const used=h=>h.vms.reduce((n,v)=>n+v.vcpu,0);
const watts=()=>hosts.reduce((n,h)=>n+(h.on?IDLE+PER_VCPU*used(h):0),0);
const hostOf=v=>hosts.find(h=>h.vms.includes(v));
const byName=name=>hosts.flatMap(h=>h.vms).find(v=>v.name===name);
const hide=()=>tip.hidden=true;
const say=t=>log.textContent=t;
const issue=(v,h)=>!h.on?'That host is off.':used(h)+v.vcpu>CAP?h.name+' has '+(CAP-used(h))+' vCPU free. This VM needs '+v.vcpu+'.':'';
const move=(v,to)=>{const from=hostOf(v);from.vms.splice(from.vms.indexOf(v),1);to.vms.push(v)};
function read(){
 const target=watts(),start=current??target;
 const ratio=target/(hosts.length*(IDLE+PER_VCPU*CAP));
 count.textContent=hosts.filter(h=>h.on).length+' of '+hosts.length+' hosts on';
 $('.needle').style.transform='rotate('+(ratio*210-105)+'deg)';
 const points=(i,r)=>{const a=(i*2.1-195)*Math.PI/180;return (170+r*Math.cos(a)).toFixed(2)+' '+(171+r*Math.sin(a)).toFixed(2)};
 $('.lit').setAttribute('d',Array.from({length:Math.round(ratio*100)+1},(_,i)=>'M'+points(i,127)+'L'+points(i,147)).join(''));
 cancelAnimationFrame(frame);
 if(start===target||reduced.matches){power.textContent=fmt(target);current=target;return}
 const t0=performance.now();
 function update(t){
  const progress=Math.max(0,Math.min(1,(t-t0)/430));
  current=start+(target-start)*(1-(1-progress)**3);
  power.textContent=fmt(current);
  if(progress<1)frame=requestAnimationFrame(update);
 }
 frame=requestAnimationFrame(update);
}
function fitRows(){
 for(const row of all('.blocks',servers)){
  row.classList.toggle('crowded',row.clientWidth<44*row.children.length);
 }
}
new ResizeObserver(fitRows).observe(servers);
function draw(highlight=[]){
 hide();
 const rects=new Map(all('.vm',servers).map(b=>[b.dataset.vm,b.getBoundingClientRect()]));
 servers.innerHTML=hosts.map((h,i)=>{
  const enabled=selected&&hostOf(selected)!==h&&!issue(selected,h);
  const buttons=h.vms.map(v=>'<button class="vm'+(selected===v?' selected':'')+(highlight.includes(v)?' moving':'')+'" style="--w:'+v.vcpu+'" data-vm="'+v.name+'" aria-label="'+v.name+', '+v.vcpu+' vCPU on '+h.name+'"'+(selected||busy||confirm?' disabled':'')+'>'+v.vcpu+'</button>').join('');
  return '<div data-id="'+i+'" class="server'+(h.on?'':' off')+(enabled?' pick':'')+'" data-load="'+used(h)+'" style="--delay:-'+(i*.73)+'s"><div class="bezel"><i></i><span><span class="long">compute</span>'+(i+1)+'</span></div><div class="blocks">'+buttons+'</div><span class="capacity">'+(h.on?used(h)+'/32':'OFF')+'</span><span class="vents"></span>'+(enabled?'<button class="dest" aria-label="Move to '+h.name+', '+(CAP-used(h))+' vCPU free"></button>':'')+'</div>';
 }).join('');
 fitRows();
 if(!reduced.matches)for(const b of all('.vm',servers)){
  const a=rects.get(b.dataset.vm), c=b.getBoundingClientRect();
  if(a&&(a.top!==c.top||a.left!==c.left)){
   b.animate([{transform:'translate('+(a.left-c.left)+'px,'+(a.top-c.top)+'px)'},{transform:'none'}],{duration:510,easing});
  }
 }
 read();
}
function clean(){
 selected=confirm=null;
 cancel.hidden=true;plan.hidden=false;
 plan.disabled=false;reset.disabled=false;plan.innerHTML=initial;
}
function start(){
 if(busy)return;
 hosts=START.map(([name,list])=>({name,on:true,vms:list.map(([name,vcpu,project])=>({name,vcpu,project}))}));
 clean();draw();say(hint);
}
function abort(){
 const name=selected?.name||confirm?.vm?.name;
 clean();draw();say(hint);
 if(name) $('[data-vm="'+name+'"]')?.focus();else plan.focus();
}
function select(v){
 clean();
 selected=v;
 cancel.hidden=false;plan.hidden=true;
 draw();say('Choose a destination for '+v.name+' ('+v.vcpu+' vCPU).');
 const dest=$('.dest');
 if(dest)dest.focus({preventScroll:true});else{clean();draw();say('No other active host has room for this VM.')}
}
function request(v,h){
 clean();
 if(hostOf(v)===h){draw();say(hint);return}
 const warning=issue(v,h);
 if(warning){draw();say(warning);return}
 confirm={vm:v,to:h};
 plan.textContent='Migrate';cancel.hidden=false;
 draw([v]);say('Move '+v.name+' from '+hostOf(v).name+' to '+h.name+'?');
 plan.focus();
}
function askPlan(){
 const p=makePlan();
 if(!p.off.length){say('Every powered host is needed. Reset to try another plan.');return}
 confirm=p;plan.textContent='Apply plan';cancel.hidden=false;
 draw(p.moves.map(m=>m.vm));
 say(p.moves.length+' moves · '+p.off.length+' hosts off · '+fmt(watts())+' W → '+fmt(p.after)+' W');
}
async function apply(){
 busy=true;plan.disabled=reset.disabled=true;cancel.hidden=true;
 const p=confirm;const before=watts();
 if(p.vm){
  move(p.vm,p.to);say('Moved '+p.vm.name+' to '+p.to.name+'.');
 }else{
  plan.textContent='Applying plan…';
  for(const {vm,to} of p.moves){
   move(vm,to);draw();say('Moving '+vm.name+' to '+to.name+'…');await sleep(355);
  }
  for(const h of p.off){
   h.on=false;draw();
   if(!reduced.matches)all('.server',servers)[hosts.indexOf(h)].animate([{opacity:.44},{opacity:1}],{duration:420,easing});
   say('Switching off '+h.name+'…');await sleep(490);
  }
  say(p.off.length+' hosts off. The same '+hosts.reduce((n,h)=>n+used(h),0)+' vCPUs now use '+fmt(before-watts())+' W less.');
 }
 busy=false;clean();draw();
 if(!p.vm)plan.textContent='Reset rack';
 plan.focus({preventScroll:true});
}
plan.onclick=()=>{if(busy)return;if(confirm)apply();else if(plan.textContent==='Reset rack')start();else askPlan()};
cancel.onclick=abort;
reset.onclick=start;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy&&(selected||confirm))abort()});
servers.addEventListener('click',e=>{
 if(busy||confirm)return;
 const b=e.target.closest('.vm'),row=e.target.closest('.server');
 if(!row)return;
 if(selected)request(selected,hosts[Number(row.dataset.id)]);
 else if(b)select(byName(b.dataset.vm));
});
servers.addEventListener('pointerdown',e=>{
 const b=e.target.closest('.vm');
 if(!b||busy||selected||confirm||e.button!==0||!e.isPrimary)return;
 const v=byName(b.dataset.vm),rect=b.getBoundingClientRect();
 let ghost,over;
 b.setPointerCapture(e.pointerId);
 const clear=()=>over?.classList.remove('ok','bad');
 b.onpointermove=ev=>{
  if(!ghost){
   if(Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return;
   ghost=b.cloneNode(true);ghost.className='vm ghost';ghost.style.width=rect.width+'px';
   ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;delete ghost.dataset.vm;
   document.body.append(ghost);b.classList.add('lifted');hide();
  }
  ghost.style.transform='translate('+(rect.left+ev.clientX-e.clientX)+'px,'+(rect.top+ev.clientY-e.clientY)+'px)';
  clear();over=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.server');
  if(over)over.classList.add(issue(v,hosts[+over.dataset.id])?'bad':'ok');
 };
 b.onpointerup=b.onpointercancel=ev=>{
  b.onpointermove=b.onpointerup=b.onpointercancel=null;
  clear();
  if(!ghost)return;
  ghost.remove();b.classList.remove('lifted');
  if(ev.type==='pointerup'&&over)request(v,hosts[+over.dataset.id]);else draw();
 };
});
function show(e){
 const b=e.target.closest('.vm');
 if(!b||b.disabled||e.pointerType==='touch')return;
 const v=byName(b.dataset.vm),r=b.getBoundingClientRect();
 tip.textContent=v.name+' · '+hostOf(v).name+'\n'+v.vcpu+' vCPU · '+FLAVOR[v.vcpu][1]+' GB RAM · '+v.project;
 tip.hidden=false;
 tip.style.transform='translate('+Math.max(8,Math.min(r.left,innerWidth-tip.offsetWidth-12))+'px,'+(r.top<75?r.bottom+5:r.top-tip.offsetHeight-5)+'px)';
}
servers.addEventListener('pointerover',show);
servers.addEventListener('focusin',show);
servers.addEventListener('pointerout',hide);
servers.addEventListener('focusout',hide);
addEventListener('scroll',hide,{passive:true});
start();

// Take the initial plan once. Trying a preset never moves a VM in the editable rack.
const previewPlan = makePlan();
const baseline = watts();
const source = hostOf(byName('research-ml-19')).name;
const destination = 'compute2';
const scene = $('.rack-scene');
const description = $('.hero-desc');
const intro = description.textContent;
const toggle = $('.draw-toggle');
const migrate = $('[data-migrate]');
const consolidate = $('[data-consolidate]');
const slabs = all('.slab',scene);
const inactive = previewPlan.off.map(host => host.name);
let mode = 'start';

const showPreview = (next, expanded = true) => {
 mode = next;
 const saving = mode === 'plan';
 const moved = mode === 'move';
 const active = moved ? destination : source;
 const open = expanded && !saving;
 scene.classList.toggle('closed', !open);
 scene.classList.toggle('moved', moved);
 scene.classList.add('touched');
 slabs.forEach(slab => {
  slab.classList.toggle('open', open && slab.dataset.host === active);
  slab.classList.toggle('offline', saving && inactive.includes(slab.dataset.host));
 });
 toggle.hidden = saving;
 toggle.setAttribute('aria-expanded', String(open));
 $('span',toggle).textContent = open ? 'Close server' : 'Open server';
 $('span',migrate).textContent = moved ? 'Move it back' : 'Move a VM';
 consolidate.textContent = saving ? 'Reset rack' : 'Consolidate';
 $('[data-selection]').textContent = saving ? `${previewPlan.moves.length} moves` : active;
 $('[data-active]').textContent = `${slabs.length - (saving ? inactive.length : 0)} of ${slabs.length}`;
 $('[data-estimate]').textContent = `${fmt(saving ? previewPlan.after : baseline)} W`;
 $('#rack-art-desc').textContent = saving ? `${inactive.join(', ')} are off in this simulation.` :
  open ? `Server ${active} is open, showing research-ml-19.` : 'All six servers are closed.';
 description.textContent = saving ?
  `${previewPlan.moves.length} moves free up ${inactive.length} servers. Switching them off would save an estimated ${fmt(baseline-previewPlan.after)} W.` :
  moved ? `research-ml-19 moved to ${destination}. All six hosts are still on, so estimated power stays the same.` : intro;
};
toggle.onclick = () => showPreview(mode, toggle.getAttribute('aria-expanded') !== 'true');
migrate.onclick = () => showPreview(mode === 'move' ? 'start' : 'move');
consolidate.onclick = () => showPreview(mode === 'plan' ? 'start' : 'plan');

// Batch the point cloud into three paths so motion only composites three layers.
const dust = $('.particles',scene);
for(let layer=0; layer<3; layer++){
 const path = document.createElementNS(dust.namespaceURI,'path');
 const points = [];
 for(let i=0;i<550;i++){
  const drift = Math.random() ** 2 * (80 + 50*layer);
  const x = Math.round(553 + drift + Math.random()*26);
  const y = Math.round(140 + Math.random()*370 - drift*.58);
  points.push(`M${x} ${y}h.1`);
 }
 path.setAttribute('d',points.join(''));
 dust.append(path);
}
})();
