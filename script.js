const $=s=>document.querySelector(s);
const ORDER=['Benefits','VP','Fuel','SDRs'];
let mode='file',groups={},busy=false,history=loadH();

function loadH(){try{return JSON.parse(localStorage.getItem('sj_hist')||'[]')}catch(e){return[]}}
function saveH(){try{localStorage.setItem('sj_hist',JSON.stringify(history))}catch(e){}}
const key=n=>String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim();
const w=p=>p.c;
const hasC=p=>p.c>0;
const fmt=n=>n.toLocaleString('pt-BR');
const pct=x=>(x*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const grp=d=>{const t=String(d||'').trim();return /^SDR/i.test(t)?'SDRs':t};
const cup=(I,F,G)=>{if(typeof I==='number')return Math.floor(I);const a=(typeof F==='number'&&F>0&&typeof G==='number')?G/F:0;return a<1?0:a>1.2?21:Math.floor(a*100-99)};
function say(t,err){const m=$('#msg');m.textContent=t;m.className='msg'+(err?' err':'')}
function readFile(f){
  const r=new FileReader();
  r.onload=e=>{
    try{
      if(typeof XLSX==='undefined')throw new Error('A biblioteca de leitura não carregou. Confira a internet e abra a página de novo.');
      const wb=XLSX.read(e.target.result,{type:'array'});
      const g={};let total=0;
      for(const name of wb.SheetNames){
        const rows=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,raw:true,defval:null});
        const hi=rows.findIndex(r=>r&&r.some(c=>typeof c==='string'&&c.trim().toUpperCase()==='DIRETORIA'));
        if(hi<0)continue;
        const h=rows[hi].map(c=>typeof c==='string'?c.trim().toUpperCase():'');
        const ci={d:h.indexOf('DIRETORIA'),n:h.indexOf('REPRESENTANTE'),f:h.indexOf('META OUT'),g:h.indexOf('REAL OUT'),c:h.indexOf('CUPONS')};
        if(ci.n<0)continue;
        for(const r of rows.slice(hi+1)){
          if(!r||!r[ci.d]||!r[ci.n])continue;
          const nome=String(r[ci.n]).trim();if(!nome)continue;
          const k=grp(r[ci.d]);
          (g[k]=g[k]||[]).push({n:nome,c:cup(ci.c>=0?r[ci.c]:null,r[ci.f],r[ci.g]),d:k});
          total++;
        }
        if(total)break;
      }
      if(!total)throw new Error('Não encontrei as colunas DIRETORIA e REPRESENTANTE nesta planilha.');
      groups=g;$('#fileinfo').textContent=f.name+' · '+total+' pessoas lidas';
      say('Planilha carregada.');buildSelect();render();
    }catch(err){groups={};$('#fileinfo').textContent='Nenhuma planilha anexada.';say(err.message,true);buildSelect();render()}
  };
  r.readAsArrayBuffer(f);
}
function pasted(){
  const m=new Map();
  $('#txt').value.split(/\r?\n/).forEach(l=>{const n=l.trim();if(!n)return;const k=key(n);
    if(m.has(k))m.get(k).c++;else m.set(k,{n,c:1,d:$('#dir').value})});
  return [...m.values()];
}
function pool(){return mode==='file'?(groups[$('#dir').value]||[]):pasted()}
function eligible(){const s=new Set(history.map(x=>key(x.nome)));return pool().filter(p=>hasC(p)&&!s.has(key(p.n)))}

function buildSelect(){
  const sel=$('#dir'),cur=sel.value;
  let names=mode==='file'?Object.keys(groups):ORDER.slice();
  if(mode==='file')names.sort((a,b)=>{const i=ORDER.indexOf(a),j=ORDER.indexOf(b);return (i<0?9:i)-(j<0?9:j)||a.localeCompare(b)});
  sel.innerHTML='';
  if(!names.length){sel.innerHTML='<option value="">Anexe a planilha primeiro</option>';return}
  names.forEach(n=>{const o=document.createElement('option');o.value=n;o.textContent=n;sel.appendChild(o)});
  if(names.includes(cur))sel.value=cur;
}
function rnd(n){const a=new Uint32Array(1),lim=4294967296-(4294967296%n);do{crypto.getRandomValues(a)}while(a[0]>=lim);return a[0]%n}
function pick(list){const tot=list.reduce((s,p)=>s+w(p),0);let x=rnd(tot);for(const p of list){x-=w(p);if(x<0)return p}return list[0]}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function spin(names){
  const t=$('#ticker');t.hidden=false;t.classList.add('spin');
  if(!reduced()){const end=Date.now()+1700;while(Date.now()<end){t.textContent=names[rnd(names.length)];await sleep(75)}}
  t.classList.remove('spin');t.hidden=true;
}
async function sortear(){
  if(busy)return;
  const dir=$('#dir').value,base=eligible(),q=parseInt($('#qty').value,10);
  if(!dir)return say('Escolha a diretoria.',true);
  if(!base.length)return say('Não há participantes disponíveis nesta diretoria.',true);
  if(!(q>=1))return say('Informe quantos serão sorteados (mínimo 1).',true);
  if(q>base.length)return say('Só há '+base.length+' pessoa(s) disponível(is). Diminua a quantidade.',true);
  busy=true;$('#go').disabled=true;say('');$('#idle').hidden=true;$('#winners').innerHTML='';
  let rest=base.slice();
  for(let i=0;i<q;i++){
    const tot=rest.reduce((s,p)=>s+w(p),0),p=pick(rest);
    await spin(rest.map(x=>x.n));
    const ch=w(p)/tot;
    history.push({id:Date.now()+i,ts:new Date().toISOString(),dir:dir,nome:p.n,c:p.c,ch:ch});saveH();
    const d=document.createElement('div');d.className='win new';
    d.innerHTML='<div class="n"></div><div class="m"><span class="o"></span>'+fmt(p.c)+' cupom(ns) · '+pct(ch)+' de chance</div>';
    d.querySelector('.n').textContent=p.n;d.querySelector('.o').textContent=dir;
    $('#winners').appendChild(d);
    rest=rest.filter(x=>x!==p);
  }
  busy=false;$('#go').disabled=false;render();
}
function render(){
  const full=pool(),all=full.filter(hasC),semc=full.length-all.length,won=new Set(history.map(x=>key(x.nome))),el=all.filter(p=>!won.has(key(p.n))),out=all.filter(p=>won.has(key(p.n)));
  const tot=el.reduce((s,p)=>s+w(p),0);
  el.sort((a,b)=>w(b)-w(a)||a.n.localeCompare(b.n));
  $('#sum').innerHTML=full.length?'<div>'+el.length+' <span>participantes disponíveis</span></div><div>'+fmt(tot)+' <span>cupons no sorteio</span></div>'+(out.length?'<div>'+out.length+' <span>já sorteado(s)</span></div>':'')+(semc?'<div>'+semc+' <span>sem cupom</span></div>':''):'';
  const tb=$('#rows');tb.innerHTML='';
  if(!all.length){tb.innerHTML='<tr><td colspan="4" class="empty">Nenhum participante para mostrar.</td></tr>'}
  const zero=full.filter(p=>!hasC(p)&&!won.has(key(p.n)));
  el.concat(zero,out).forEach(p=>{
    const isOut=won.has(key(p.n)),isZero=!hasC(p)&&!isOut,tr=document.createElement('tr');if(isOut)tr.className='out';else if(isZero)tr.className='zero';
    const a=document.createElement('td');a.textContent=p.n;
    const b=document.createElement('td');b.className='r';b.textContent=p.c;
    const c=document.createElement('td');c.className='r';c.textContent=isOut?'–':(isZero?'0%':pct(w(p)/tot));
    const d=document.createElement('td');d.innerHTML=isOut?'<span class="tag">já sorteado</span>':(isZero?'sem cupom':'');
    tr.append(a,b,c,d);tb.appendChild(tr);
  });
  $('#qty').max=Math.max(el.length,1);
  $('#cnt').textContent=history.length;
  const hb=$('#hrows');hb.innerHTML='';
  if(!history.length)hb.innerHTML='<tr><td colspan="6" class="empty">Nenhum sorteio realizado ainda.</td></tr>';
  history.slice().reverse().forEach(h=>{
    const idx=history.indexOf(h)+1,tr=document.createElement('tr');
    [idx,new Date(h.ts).toLocaleString('pt-BR'),h.dir,h.nome,h.c].forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===4)td.className='r';tr.appendChild(td)});
    const td=document.createElement('td'),bt=document.createElement('button');bt.className='btn s';bt.textContent='Remover';
    bt.onclick=()=>{if(confirm('Remover '+h.nome+' do histórico? A pessoa volta a participar dos próximos sorteios.')){history=history.filter(x=>x.id!==h.id);saveH();render()}};
    td.appendChild(bt);tr.appendChild(td);hb.appendChild(tr);
  });
}
function setMode(m){
  mode=m;$('#m-file').setAttribute('aria-pressed',m==='file');$('#m-paste').setAttribute('aria-pressed',m==='paste');
  $('#box-file').hidden=m!=='file';$('#box-paste').hidden=m!=='paste';buildSelect();render();
}
function tab(h){
  $('#p-s').hidden=h;$('#p-h').hidden=!h;
  $('#tb-s').setAttribute('aria-selected',!h);$('#tb-h').setAttribute('aria-selected',h);
}
function exportar(){
  if(typeof XLSX==='undefined')return alert('A biblioteca de Excel não carregou. Confira a internet.');
  if(!history.length)return alert('O histórico está vazio.');
  const aoa=[['Nº','Data e hora','Diretoria','Sorteado','Cupons']];
  history.forEach((h,i)=>aoa.push([i+1,new Date(h.ts).toLocaleString('pt-BR'),h.dir,h.nome,h.c]));
  const ws=XLSX.utils.aoa_to_sheet(aoa);ws['!cols']=[{wch:5},{wch:20},{wch:14},{wch:42},{wch:8}];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Histórico');
  XLSX.writeFile(wb,'historico_sorteio.xlsx');
}
$('#m-file').onclick=()=>setMode('file');
$('#m-paste').onclick=()=>setMode('paste');
$('#tb-s').onclick=()=>tab(false);
$('#tb-h').onclick=()=>tab(true);
$('#go').onclick=sortear;
$('#dir').onchange=render;
$('#txt').oninput=render;
$('#exp').onclick=exportar;
$('#clr').onclick=()=>{if(history.length&&confirm('Apagar todo o histórico? Exporte para Excel antes, se precisar guardar.')){history=[];saveH();render()}};
$('#file').onchange=e=>{if(e.target.files[0])readFile(e.target.files[0])};
const dz=$('#drop');
['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over')}));
['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('over')}));
dz.addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(f)readFile(f)});
buildSelect();render();
