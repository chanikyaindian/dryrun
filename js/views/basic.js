import { crossing, traceTiming } from './motion.js';
import { eh, RM } from '../core.js';
import { rep } from '../engine/js-engine.js';

export function structureTitle(title, name, detail) {
  let meta = title.firstElementChild;
  if (!meta) {
    meta = document.createElement('span');
    meta.className = 'structure-meta';
    title.replaceChildren(document.createTextNode(name), meta);
  } else if (title.firstChild.data !== name) {
    title.firstChild.data = name;
  }
  const description = ' · ' + detail;
  if (meta.textContent !== description) meta.textContent = description;
}

let kc = 0, duration = 336;
const GK = new Map();
function rp(heap, value, depth = 0) {
  if (value?.p !== undefined) return value.p;
  if (value?.f) return '<' + (value.c ? 'class ' : 'function ') + value.f + '>';
  if (!value?.r) return Number.isNaN(value) ? 'nan' : rep(value, 1);
  const item = heap[value.r];
  if (!item || depth > 2) return '…';
  if (item.k === 'o' && depth) return '<' + item.c + '>';
  const inner = item.v.slice(0, 8).map(entry => {
    if (item.k === 'd' || item.k === 'o') {
      const [key, field] = entry;
      return (item.k === 'd' ? rep(key, 1) + ': ' : key + '=') + rp(heap, field, depth + 1);
    }
    return rp(heap, entry, depth + 1);
  });
  if (item.v.length > 8) inner.push('…');
  const text = inner.join(', ');
  if (item.k === 'o') return item.c + '(' + text + ')';
  if (item.k === 's' || item.k === 'd') return item.k === 's' && !text ? 'set()' : '{' + text + '}';
  if (item.k === 't') return '(' + text + (inner.length === 1 ? ',' : '') + ')';
  return '[' + text + ']';
}

function keysFor(prev,pk,arr){const used=new Set(),res=new Array(arr.length);
  arr.forEach((v,i)=>{if(pk[i]!==undefined&&prev[i]===v){res[i]=pk[i];used.add(pk[i]);}});
  arr.forEach((v,i)=>{if(res[i]!==undefined)return;let b=-1;
    for(let q=0;q<prev.length;q++){if(used.has(pk[q])||prev[q]!==v)continue;if(b<0||Math.abs(q-i)<Math.abs(b-i))b=q;}
    if(b>=0){res[i]=pk[b];used.add(pk[b]);}else res[i]='n'+(++kc);});return res;}
function drawList(el,name,h,ptrs,id,s,cue = undefined,spacious = false,speed = 0){
  const a=h.v,n=a.length;
  const primary = name.split(', ')[0];
  const label = /^s:/.test(id) ? 'string' : /stack|^stk$/i.test(primary) ? 'stack' :
    /queue|deque|^dq$/i.test(primary) ? 'queue' : h.label || (h.k === 't' ? 'tuple' : 'array');
  const num = n > 0 && !['queue', 'stack', 'deque'].includes(label) && a.every(Number.isFinite);
  const W = Math.max(32, Math.min(spacious ? 80 : 56, Math.floor(((el.clientWidth || 600) - 24) / Math.max(n,1))));
  const gap = W > 55 ? 10 : 6;
  const extra = spacious && num ? Math.max(0, Math.min(112, Math.floor((el.parentElement.clientHeight - 240) * .55))) : 0;
  if(!el._row){el.innerHTML='<div class="hd"></div><div class="row"></div>';el._row=el.lastChild;el._c=new Map();el._p=new Map();el._k=[];el._a=[];el._ix=[];el._seen=0;el._sig=null;}
  const row=el._row,first=!el._seen;el._seen=1;
  const moving = !first && speed > 0 && Math.max(n, el._a.length) <= 128 && !RM;
  const timing = traceTiming(speed);
  row.dataset.structure = label;
  structureTitle(el.firstChild, name, name === label ? n + (n === 1 ? ' item' : ' items') : label + '[' + n + ']');
  const [mn,mx]=num?(cue?.barDomain??[Math.min(0,...a),Math.max(0,...a)]):[0,1];
  const scale=Math.max(Math.abs(mn),Math.abs(mx),1),span=(mx/scale-mn/scale)||1;
  const zero = num ? 22 + (84 + extra) * (mx / scale) / span : 48;
  const rail = num ? (mn < 0 ? 134 : 124) + extra : 66;
  const hh=v=>num?Math.max(23,Math.round((84+extra)*Math.abs(v/scale)/span)):40;
  const keys=keysFor(el._a,el._k,a),ks=new Set(keys),pi=new Set(ptrs.map(x=>x[1]));
  const pm=Object.fromEntries(ptrs);let dim=null,win=null;
  for(const [p1,p2] of [['lo','hi'],['low','high'],['l','r'],['left','right'],['start','end']])if(p1 in pm&&p2 in pm&&pm[p1]<=pm[p2]&&pm[p2]<n){const g=[pm[p1],pm[p2]];if('mid' in pm||p1=='lo'||p1=='low')dim=g;else win=g;break;}
  row.style.width=n*W+'px';
  if (cue?.pair && cue.pair[0] !== cue.pair[1]) {
    const [left, right] = [...cue.pair].sort((a, b) => a - b);
    const bracket = row._bracket ??= document.createElement('span');
    bracket.className = 'array-bracket';
    bracket.style.left = (left + .5) * W + 'px';
    bracket.style.width = (right - left) * W + 'px';
    bracket.style.top = rail - 11 + 'px';
    if (!bracket.parentNode) row.append(bracket);
  } else row._bracket?.remove();
  row.toggleAttribute('data-bars',num);
  row.style.setProperty('--plot-zero',zero+'px');
  if(cue?.window)win=cue.window;
  if(cue?.outside)dim=cue.outside;
  while(el._ix.length<n){const d=document.createElement('div');d.className='ix';row.appendChild(d);el._ix.push(d);}
  while(el._ix.length>n)el._ix.pop().remove();
  el._ix.forEach((d,i)=>{d.textContent=i;d.style.top=rail+'px';d.style.width=W+'px';d.style.transform=`translateX(${i*W}px)`;});
  for (const [key, cell] of el._c) {
    if (ks.has(key)) continue;
    el._c.delete(key);
    cell._move?.cancel();
    if (!moving) { cell.remove(); continue; }
    cell.classList.add('out');
    const exit = cell.animate([{ opacity: 1 }, { opacity: 0, translate: '0 -12px' }], {
      duration: timing.duration * .52, easing: 'ease-out',
    });
    exit.onfinish = exit.oncancel = () => cell.remove();
  }
  const previous = new Map(el._k.map((k, i) => [k, i]));
  keys.forEach((k,i) => {
    let d = el._c.get(k);
    const fresh = !d;
    const y = num ? (a[i] < 0 ? zero : zero - hh(a[i])) : 10;
    const x = i * W + gap / 2;
    if (fresh) {
      d = document.createElement('div');
      d.appendChild(document.createElement('code'));
      d.className = 'cell';
      row.appendChild(d);
      el._c.set(k, d);
    }
    const moved = !fresh && previous.get(k) !== i;
    d._move?.cancel();
    d.style.width = W - gap + 'px';
    d.style.height = hh(a[i]) + 'px';
    d.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    d.firstChild.textContent = a[i] && typeof a[i] === 'object' ? rp(s.H,a[i]) : rep(a[i]);
    d.title = d.textContent;
    d.dataset.index = i;
    d.toggleAttribute('data-negative', num && a[i] < 0);
    d.classList.toggle('chg', !first && (fresh || (num && moved)));
    if (moving && moved) {
      const dx = d._x - x, dy = d._y - y;
      const swap = num && keys[previous.get(k)] === el._k[i];
      const frames = swap ? crossing(dx, dy) : [{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }];
      d._move = d.animate(frames, { ...timing, composite: 'add' });
    } else if (moving && fresh) {
      d._move = d.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], timing);
    }
    d._x = x;
    d._y = y;
    const inWindow=!!win&&i>=win[0]&&i<=win[1];
    d.classList.toggle('on',pi.has(i)||Boolean(cue?.active?.includes(i)));d.classList.toggle('rd',!!s?.rd?.includes(id+':'+i)||Boolean(cue?.related?.includes(i)));d.classList.toggle('dim',!!dim&&(i<dim[0]||i>dim[1]));d.classList.toggle('win',inWindow);
    if(inWindow)d.dataset.inWindow='true';else delete d.dataset.inWindow;
  });
  el._k=keys;el._a=a.slice();
  const by=new Map(),alive=new Set();let mxr=1;
  ptrs.forEach(([k,v])=>{if(v>=0&&v<n){if(!by.has(v))by.set(v,[]);by.get(v).push(k);}});
  by.forEach((ns,idx)=>{mxr=Math.max(mxr,ns.length);ns.forEach((nm,r)=>{alive.add(nm);let p=el._p.get(nm);const tr=`translate(${idx*W}px,${rail+21+r*23}px)`;
    if(!p){p=document.createElement('div');p.className='pt';p.textContent=nm;p.title=nm;row.appendChild(p);el._p.set(nm,p);p.style.transform=tr;}
    p.style.width=W+'px';p.style.transform=tr;});});
  el._p.forEach((p,nm)=>{if(!alive.has(nm)){p.remove();el._p.delete(nm);}});
  row.style.height=(rail+26+mxr*23)+'px';}
export function collectionView(heap, item, prior, oldHeap) {
  const set = item.k === 's';
  const previous = new Set(set && prior?.k === 's' ? prior.v.map(x => rp(oldHeap, x)) : []);
  const members = item.v.map(entry => {
    const label = rp(heap, entry);
    const added = set && prior?.k === 's' && !previous.delete(label);
    return { label, entry, added };
  });
  if (set) members.sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true }));
  const description = members.length ? (set ? 'Unique members · unordered' : 'Indexed · immutable') : set ? 'Empty set' : 'Empty tuple';
  return { members, removed: [...previous], description };
}

function drawCard(el,name,s,h,pv,id){el._row=null;el._sig=null;
  const title = document.createElement('div');
  title.className = 'hd';
  structureTitle(title, name, (h.c || { d: 'dict', s: 'set', t: 'tuple', l: 'list' }[h.k]) + '[' + h.v.length + ']');
  const entries = document.createElement('div');
  entries.className = 'visual-values';
  const prior = pv?.H[id];
  if (h.k === 's' || h.k === 't') {
    const { members, removed, description } = collectionView(s.H, h, prior, pv?.H);
    entries.classList.add('collection');
    entries.dataset.kind = h.k;
    const caption = document.createElement('small');
    caption.textContent = description;
    const row = document.createElement('div');
    row.className = 'members';
    members.forEach(({ label, added }, i) => {
      const cell = document.createElement('code');
      cell.textContent = label;
      if (added) cell.dataset.cue = '';
      if (h.k === 't') {
        const index = document.createElement('small');
        index.textContent = i;
        cell.append(index);
      }
      row.append(cell);
    });
    entries.append(caption, row);
    if (removed.length) {
      const note = document.createElement('small');
      note.textContent = 'Removed ' + removed.join(', ');
      entries.append(note);
    }
    el.replaceChildren(title, entries);
    return;
  }
  const mk = (h, H) => h.k === 'd' || h.k === 'o'
    ? h.v.map(([a,b]) => (h.k === 'd' ? rep(a, 1) : a) + ' → ' + rp(H,b))
    : h.v.map((x,i) => i + ': ' + rp(H,x));
  const L = mk(h,s.H), PL = prior ? mk(prior,pv.H) : null;
  L.forEach((value, i) => {
    const entry = document.createElement('div');
    entry.className = PL && PL[i] !== value ? 'l2 chg' : 'l2';
    entry.textContent = value;
    entries.append(entry);
  });
  el.replaceChildren(title, entries);
}
function diffs(pr,s){const o=[],a=pr.F[pr.F.length-1].v,b=s.F[s.F.length-1].v;
  for(const k in b){const x=a[k],y=b[k];
    if(y&&y.r&&x&&x.r){const p=pr.H[x.r],q=s.H[y.r];
      if(p.k=='l'&&q.k=='l'){q.v.forEach((e,i)=>{if(i<p.v.length&&p.v[i]!==e&&(!e||typeof e!='object'))o.push(`${k}[${i}]: ${rep(p.v[i],1)} → ${rep(e,1)}`);});if(q.v.length!=p.v.length)o.push(`${k}: len ${p.v.length} → ${q.v.length}`);continue;}}
    const sx=x===undefined?'—':rp(pr.H,x),sy=rp(s.H,y);if(sx!==sy)o.push(`${k}: ${sx} → ${sy}`);}
  return o.slice(0,6);}
const NS='http://www.w3.org/2000/svg',GN=new Map(),GT=new Map(),GL=new Map();let GE=null,GED=[],raf=0;
const isNode = item => item.v.some(([field]) => /^(next|prev|left|right|children|neighbors|neighbours)$/.test(field));
const mkn=(t,c,p)=>{const e=document.createElementNS(NS,t);if(c)e.setAttribute('class',c);p.appendChild(e);return e;};
function glide(o,x,y){if(!duration || o.x===undefined){o.on=0;o.x=o.tx=x;o.y=o.ty=y;o.el.setAttribute('transform',`translate(${x},${y})`);return;}
  if(o.tx!==x||o.ty!==y){o.fx=o.x;o.fy=o.y;o.tx=x;o.ty=y;o.t0=performance.now();o.on=1;if(!raf)raf=requestAnimationFrame(tick);}}
function tick(now){raf=0;let live=0;const D=RM?1:duration;
  for(const o of[...GN.values(),...GT.values()]){if(!o.on)continue;const k=Math.min(1,(now-o.t0)/D),e=1-Math.pow(1-k,3);
    o.x=o.fx+(o.tx-o.fx)*e;o.y=o.fy+(o.ty-o.fy)*e;o.el.setAttribute('transform',`translate(${o.x},${o.y})`);if(k<1)live=1;else o.on=0;}
  edgesUp();if(live)raf=requestAnimationFrame(tick);}
function edgesUp(){GED.forEach(([k,a,b])=>{const p=GL.get(k),A=GN.get(a),B=GN.get(b);if(!p||!A||!B)return;let dx=B.x-A.x,dy=B.y-A.y;const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;
  p.setAttribute('d',`M${A.x+dx*23},${A.y+dy*21}L${B.x-dx*27},${B.y-dy*25}`);const z=GK.get(k);if(z){const next=z.textContent==='next';z.setAttribute('x',(A.x+B.x)/2+(next?0:6));z.setAttribute('y',(A.y+B.y)/2-(next?8:0));}});}
function drawGraph(wrap,s,fr,speed){duration = RM ? 0 : traceTiming(speed).duration; const H=s.H,inst=id=>H[id]&&H[id].k=='o',tags=new Map(),seen=new Set(),q=[],outs=a=>H[a].v.flatMap(([f,e])=>{if(!e||!e.r)return[];const z=H[e.r];if(z.k=='o')return[[f,e.r,f==='next'?'next':'']];if(z.k=='d')return z.v.filter(([k,x])=>x&&x.r&&inst(x.r)).map(([k,x])=>[f+k,x.r,rep(k)]);if('lts'.includes(z.k))return z.v.map((x,i)=>x&&x.r&&inst(x.r)?[f+i,x.r,'']:null).filter(Boolean);return[];});
  fr.forEach(f=>Object.entries(f.v).forEach(([k,v])=>{if(v&&v.r&&inst(v.r)&&(outs(v.r).length||isNode(H[v.r]))){const a=tags.get(v.r)||tags.set(v.r,[]).get(v.r);if(!a.includes(k))a.push(k);q.push(v.r);}}));
  while(q.length){const id=q.pop();if(seen.has(id))continue;seen.add(id);outs(id).forEach(o=>q.push(o[1]));}
  if(!seen.size){if(GE)GE.style.display='none';return;}
  if(!GE){GE=document.createElement('div');GE.className='obj';GE.dataset.vizId='nodes';GE.dataset.zoomable='';GE.innerHTML='<div class="hd"></div><svg style="color:var(--mu);display:block"><defs><marker id="ar" viewBox="0 0 8 8" refX="6" refY="4" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="currentColor"/></marker></defs></svg>';wrap.prepend(GE);GE._s=GE.lastChild;GE._e=mkn('g','',GE._s);GE._n=mkn('g','',GE._s);GE._t=mkn('g','',GE._s);}
  GE.style.display='';
  const kid=(id,f)=>{const e=(H[id].v.find(x=>x[0]==f)||[])[1];return e&&e.r&&inst(e.r)?e.r:null;};
  const E=[];seen.forEach(a=>outs(a).forEach(o=>E.push([a+'>'+o[1]+':'+o[0],a,o[1],o[2]])));
  const inc=new Set(E.map(e=>e[2])),pos=new Map();let roots=[...seen].filter(i=>!inc.has(i)).sort((a,b)=>a-b),cx=0,base=0,mx=0;
  if(!roots.length)roots=[Math.min(...seen)];
  const place=(id,d)=>{if(pos.has(id))return;pos.set(id,0);const L=kid(id,'left'),R=kid(id,'right'),N=kid(id,'next'),G=outs(id).filter(o=>!/^(left|right|next|prev|parent)$/.test(o[0])).map(o=>o[1]),hf=G.length>>1;
    if(L)place(L,d+1);G.slice(0,hf).forEach(c=>place(c,d+1));pos.set(id,{x:cx++,y:d});mx=Math.max(mx,d);G.slice(hf).forEach(c=>place(c,d+1));if(R)place(R,d+1);if(N)place(N,d);};
  roots.concat([...seen]).forEach(r=>{if(pos.has(r))return;cx=0;place(r,base);base=mx+1;});
  const chain = [...seen].some(id => H[id].v.some(([key]) => key === 'next'));
  const GX=chain ? 110 : 66,GY=chain ? 104 : 74,svg=GE._s;svg.setAttribute('width',Math.max(...[...pos.values()].map(p=>p.x))*GX+80);svg.setAttribute('height',(mx+1)*GY+54);
  GN.forEach((n,id)=>{if(!seen.has(id)){n.el.remove();GN.delete(id);}});
  seen.forEach(id=>{const p=pos.get(id),x=p.x*GX+34,y=p.y*GY+56;let n=GN.get(id);
    if(!n){const g=mkn('g','nd',GE._n);g.innerHTML='<rect x="-22" y="-19" width="44" height="38" rx="12"/><text y="5" text-anchor="middle"></text>';if(duration)g.animate([{opacity:0},{opacity:1}],traceTiming(speed));n={el:g};GN.set(id,n);}
    const h=H[id],pf=h.v.find(([f,e])=>['val','value','data','key','v','item'].includes(f)&&(!e||typeof e!='object'))||h.v.find(([f,e])=>e!==null&&typeof e!='object'&&typeof e!='boolean');
    if (chain && h.v.some(([key, value]) => key === 'next' && value === null)) {
      if (!n.endLabel) {
        n.endLabel = mkn('text', 'null-link', n.el);
        n.endLabel.setAttribute('y', '37');
        n.endLabel.setAttribute('text-anchor', 'middle');
        n.endLabel.textContent = 'next → None';
        n.el.insertBefore(n.endLabel, n.el.lastChild.previousSibling);
      }
    } else if (n.endLabel) {
      n.endLabel.remove();
      n.endLabel = null;
    }
    n.el.lastChild.textContent=pf?rep(pf[1]):h.c[0];n.el.classList.toggle('hot',tags.has(id));n.el.classList.toggle('end',h.v.some(([f,e])=>/end|word|leaf|term/.test(f)&&e===true));glide(n,x,y);});
  const tk=new Set();tags.forEach((ns,id)=>ns.forEach((nm,r)=>{tk.add(nm);let t=GT.get(nm);if(!t){const e=mkn('text','tg',GE._t);e.setAttribute('text-anchor','middle');e.textContent='▾ '+nm;t={el:e};GT.set(nm,t);}const p=pos.get(id);glide(t,p.x*GX+34,p.y*GY+26-r*13);}));
  GT.forEach((t,nm)=>{if(!tk.has(nm)){t.el.remove();GT.delete(nm);}});
  GL.forEach((p,k)=>{if(!E.some(e=>e[0]==k)){p.remove();GL.delete(k);}});GK.forEach((z,k)=>{if(!E.some(e=>e[0]==k)){z.remove();GK.delete(k);}});
  E.forEach(([k,,,lb])=>{if(lb&&!GK.has(k)){const z=mkn('text','ew',GE._e);z.textContent=lb;if(lb==='next')z.setAttribute('text-anchor','middle');GK.set(k,z);}if(!GL.has(k)){const p=mkn('path','eg',GE._e);p.setAttribute('marker-end','url(#ar)');if(duration)p.animate([{opacity:0},{opacity:1}],traceTiming(speed));GL.set(k,p);}});
  GED=E;edgesUp();
  structureTitle(GE.firstChild, [...new Set([...seen].map(i => H[i].c))].join(', '), seen.size + (seen.size === 1 ? ' node' : ' nodes'));}


function resetGraph() {
  GE = null; GED = []; GN.clear(); GT.clear(); GL.clear(); GK.clear();
  cancelAnimationFrame(raf); raf = 0;
}
const graphCard = () => GE;
export { rp, drawList, drawCard, diffs, drawGraph, isNode, graphCard, resetGraph };
