/* ===== Editor de anuncios del catálogo: solo lo carga el administrador (documento admins/<uid>) =====
   Guarda en Firestore: cambios/anuncios = {list:[...], por, v}. Si ese documento no existe, el catálogo usa anuncios.js. */
import {doc,setDoc} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {signInWithEmailAndPassword,signOut} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

/* Entrada para el dueño: se abre con  catalogo/?anuncios  cuando aún no ha iniciado sesión como administrador */
export function acceso({auth,aviso}){
 const ov=document.createElement('div');
 ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9700;display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
 ov.innerHTML=`<form style="background:#fff;border-radius:18px;max-width:380px;width:100%;padding:18px;color:#111"><b style="font-size:19px">📢 Entrar para hacer anuncios</b><p style="margin:6px 0 12px;color:#555;font-size:14px;line-height:1.35">${aviso||'Use el correo y la clave de su cuenta de administrador.'}</p><input id="adem" type="email" placeholder="Correo" autocomplete="username" style="width:100%;padding:11px;font-size:16px;border:1.5px solid #bbb;border-radius:11px;margin-bottom:8px"><input id="adpw" type="password" placeholder="Clave" autocomplete="current-password" style="width:100%;padding:11px;font-size:16px;border:1.5px solid #bbb;border-radius:11px"><div id="adem2" style="min-height:22px;margin:8px 0;color:#9b1c1c;font-weight:700;font-size:14px"></div><div style="display:flex;gap:8px"><button type="submit" style="height:44px;border:0;border-radius:12px;padding:0 16px;font:800 15px system-ui;background:#1F4E8C;color:#fff">Entrar</button><button type="button" id="adno" style="height:44px;border:0;border-radius:12px;padding:0 16px;font:800 15px system-ui;background:#eee">Cancelar</button></div></form>`;
 document.body.appendChild(ov);
 const q=x=>ov.querySelector(x);q('#adno').onclick=()=>ov.remove();
 q('form').onsubmit=async e=>{e.preventDefault();const m=q('#adem2');m.textContent='Entrando…';
  try{await signInWithEmailAndPassword(auth,q('#adem').value.trim(),q('#adpw').value);ov.remove()}
  catch(er){m.textContent='Correo o clave incorrectos. Intente de nuevo.'}};
 return ov}
export async function salir(auth){try{await signOut(auth)}catch(e){}}


export function init({db,auth}){
const H=window.CYM_anuncios;if(!H)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLS=[['#C92A2A','Rojo'],['#E8590C','Naranja'],['#C77D00','Ámbar'],['#0E9F6E','Verde'],['#1F4E8C','Azul'],['#6741D9','Morado'],['#111111','Negro']];
const BADGES=['OFERTA','DESCUENTO','NUEVO','LLEGÓ','ÚLTIMAS UNIDADES'];
let LIST=[],EDIT=null,MSG='',BUSY=false;
const uid=()=>'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const colOk=c=>/^#[0-9a-fA-F]{6}$/.test(c||'')?c:'#1F4E8C';
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const estado=a=>a.pausa?['En pausa','#6b7280']:(a.hasta&&a.hasta<today()?['Vencido','#b45309']:['Activo','#0a7a2f']);
const cardOf=a=>{const C=H.cards();return C.find(c=>c.t===a.t)||(a.t?C.find(c=>H.norm(c.t).includes(H.norm(a.t))):null)};

document.head.insertAdjacentHTML('beforeend',`<style>
#cymadfab{position:fixed;left:10px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:9000;height:46px;border:0;border-radius:23px;padding:0 16px;font:800 15px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#C92A2A;color:#fff;box-shadow:0 6px 18px rgba(0,0,0,.28);cursor:pointer}
.cymad{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9600;overflow:auto;padding:12px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;font-size:16px}
.cymad *{box-sizing:border-box}
.cymad .zbx{background:#fff;border-radius:18px;max-width:560px;margin:0 auto;padding:16px}
.cymad .zhd{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px}
.cymad .zhd b{font-size:19px}
.cymad .zhd button{border:0;background:#eee;border-radius:20px;width:42px;height:42px;font-size:18px;cursor:pointer}
.cymad p.zh{margin:0 0 12px;color:#555;font-size:14px;line-height:1.35}
.cymad .zbtn{border:0;border-radius:12px;height:44px;padding:0 14px;font:800 15px system-ui,sans-serif;background:#eee;color:#111;cursor:pointer}
.cymad .zbtn.zpri{background:#1F4E8C;color:#fff}.cymad .zbtn.zok{background:#0a7a2f;color:#fff}.cymad .zbtn.zmal{background:#fde8e8;color:#9b1c1c}
.cymad .zbtn[disabled]{opacity:.5}
.cymad .zrow{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.cymad .zit{border:1px solid #ddd;border-radius:14px;padding:10px;margin:0 0 10px;display:grid;grid-template-columns:56px 1fr;gap:10px}
.cymad .zit .zth{width:56px;height:56px;border-radius:10px;background:#f3f3f3 center/contain no-repeat}
.cymad .zit .ztt{font-weight:800;font-size:15px;line-height:1.2}
.cymad .zit .zst{display:inline-block;font:800 11px system-ui,sans-serif;color:#fff;border-radius:9px;padding:3px 8px;margin-top:4px}
.cymad .zit .zac{grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap}
.cymad .zit .zac .zbtn{height:38px;font-size:14px;padding:0 11px}
.cymad label{display:block;font-weight:800;font-size:14px;margin:12px 0 4px}
.cymad input[type=text],.cymad input[type=date],.cymad textarea{width:100%;border:1.5px solid #bbb;border-radius:11px;padding:10px;font:16px system-ui,sans-serif;background:#fff;color:#111}
.cymad textarea{min-height:64px;resize:vertical}
.cymad .zres{border:1px solid #ddd;border-radius:11px;margin-top:4px;max-height:210px;overflow:auto}
.cymad .zres button{display:flex;gap:8px;align-items:center;width:100%;border:0;border-bottom:1px solid #eee;background:#fff;text-align:left;padding:7px 9px;font:14px system-ui,sans-serif;cursor:pointer}
.cymad .zres img{width:38px;height:38px;object-fit:contain;flex:0 0 auto}
.cymad .zchips{display:flex;gap:6px;flex-wrap:wrap}
.cymad .zchip{border:1.5px solid #bbb;background:#fff;border-radius:18px;height:36px;padding:0 12px;font:800 13px system-ui,sans-serif;cursor:pointer}
.cymad .zchip.zon{background:#111;color:#fff;border-color:#111}
.cymad .zsw{width:36px;height:36px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1.5px #bbb;cursor:pointer;padding:0}
.cymad .zsw.zon{box-shadow:0 0 0 3px #111}
.cymad .zpv{margin:14px 0 4px;background:#f3f4f6;border-radius:14px;padding:12px}
.cymad .zpv .adc{min-width:0;width:100%;max-width:none}
.cymad .zmsg{margin:10px 0 0;font-weight:700;font-size:14px;min-height:20px}
.cymad .zmsg.ze{color:#9b1c1c}.cymad .zmsg.zg{color:#0a7a2f}
</style>`);

const bt=document.createElement('button');bt.id='cymadfab';bt.type='button';bt.textContent='📢 Anuncios';document.body.appendChild(bt);
const ov=document.createElement('div');ov.className='cymad';ov.hidden=true;document.body.appendChild(ov);

function prevHTML(a){return H.card(a).replace(/ data-adq="[^"]*"/,' tabindex="-1"')}

function viewList(){
 ov.innerHTML=`<div class="zbx"><div class="zhd"><b>📢 Anuncios y descuentos</b><button type="button" id="adx" aria-label="Cerrar">✕</button></div>
 <p class="zh">Aquí usted crea los anuncios que salen en la primera pantalla del catálogo. Todo lo que guarde se ve de inmediato.</p>
 <div class="zrow" style="margin-bottom:12px"><button type="button" class="zbtn zok" id="adnew">＋ Nuevo anuncio</button></div>
 ${LIST.length?LIST.map((a,i)=>{const s=estado(a),card=cardOf(a),im=card&&card.im;return `<div class="zit" data-i="${i}"><div class="zth" style="${im?`background-image:url('${esc(im)}')`:''}"></div><div><div class="ztt">${a.d?'<span style="color:#C92A2A">'+esc(a.d)+'</span> · ':''}${esc(a.h)}</div><div style="font-size:13px;color:#555">${esc(a.b||'')}${a.b&&a.t?' · ':''}${esc(a.t||'')}${a.hasta?' · hasta '+esc(a.hasta):''}</div><span class="zst" style="background:${s[1]}">${s[0]}</span></div>
 <div class="zac"><button type="button" class="zbtn" data-a="ed">Editar</button><button type="button" class="zbtn" data-a="ps">${a.pausa?'Activar':'Pausar'}</button><button type="button" class="zbtn" data-a="up" ${i?'':'disabled'}>↑</button><button type="button" class="zbtn" data-a="dn" ${i<LIST.length-1?'':'disabled'}>↓</button><button type="button" class="zbtn zmal" data-a="rm">Quitar</button></div></div>`}).join(''):'<p class="zh" style="text-align:center;padding:18px 0">No hay anuncios. Toque “Nuevo anuncio” para crear el primero.</p>'}
 <div class="zmsg ${MSG[0]==='!'?'ze':'zg'}" id="admsg">${esc(MSG.replace(/^!/,''))}</div></div>`;
 ov.querySelector('#adx').onclick=cerrar;
 ov.querySelector('#adnew').onclick=()=>{EDIT={id:uid(),t:'',h:'',x:'',d:'',b:'OFERTA',c:'#C92A2A',hasta:'',pausa:false,_nuevo:1};MSG='';viewForm()};
 ov.querySelectorAll('.zit [data-a]').forEach(b=>b.onclick=async()=>{
  const i=+b.closest('.zit').dataset.i,a=LIST[i],k=b.dataset.a;
  if(k==='ed'){EDIT=Object.assign({},a);MSG='';return viewForm()}
  if(k==='rm'&&!confirm('¿Quitar este anuncio? No se puede deshacer.'))return;
  const L=LIST.slice();
  if(k==='ps')L[i]=Object.assign({},a,{pausa:!a.pausa});
  if(k==='rm')L.splice(i,1);
  if(k==='up'&&i>0)[L[i-1],L[i]]=[L[i],L[i-1]];
  if(k==='dn'&&i<L.length-1)[L[i+1],L[i]]=[L[i],L[i+1]];
  await guardar(L,k==='rm'?'Anuncio quitado.':k==='ps'?(L[i].pausa?'Anuncio en pausa: ya no se ve.':'Anuncio activado.'):'Orden cambiado.');viewList()})}

function viewForm(){
 const a=EDIT;
 ov.innerHTML=`<div class="zbx"><div class="zhd"><b>${a._nuevo?'Nuevo anuncio':'Editar anuncio'}</b><button type="button" id="adx" aria-label="Cerrar">✕</button></div>
 <label for="adq">1. Producto del anuncio (opcional)</label>
 <input type="text" id="adq" placeholder="Escriba para buscar: alicate, spray, hidrolavadora…" autocomplete="off" value="${esc(a.t)}"><div class="zres" id="adres" hidden></div>
 <p class="zh" style="margin:4px 0 0">Al elegir un producto, su foto sale en el anuncio y el botón lleva a ese producto.</p>
 <label for="add">2. Descuento en grande (opcional)</label><input type="text" id="add" maxlength="14" placeholder="Ej: 10%   o   ₡2.000 menos   o   2x1" value="${esc(a.d)}"><p class="zh" style="margin:4px 0 0">Sale enorme en el anuncio, arriba del título. Escriba corto: 10%, 20%, 2x1.</p>
 <label for="adh">3. Título</label><input type="text" id="adh" maxlength="60" placeholder="Ej: 10% de descuento en alicates" value="${esc(a.h)}">
 <label for="adx2">4. Texto pequeño (opcional)</label><textarea id="adx2" maxlength="600" style="min-height:120px" placeholder="Ej: Solo esta semana. Hasta agotar existencias. Aplica en toda la línea de alicates Truper y Pretul.">${esc(a.x)}</textarea><div id="adcnt" style="font-size:12px;color:#666;text-align:right">${(a.x||'').length} / 600 letras</div>
 <label>5. Etiqueta</label><div class="zchips" id="adb">${BADGES.map(t=>`<button type="button" class="zchip ${a.b===t?'zon':''}" data-b="${esc(t)}">${esc(t)}</button>`).join('')}<button type="button" class="zchip ${!a.b?'zon':''}" data-b="">Sin etiqueta</button></div>
 <label>6. Color</label><div class="zrow" id="adc">${COLS.map(c=>`<button type="button" class="zsw ${a.c===c[0]?'zon':''}" data-c="${c[0]}" style="background:${c[0]}" aria-label="${c[1]}"></button>`).join('')}</div>
 <label for="adhasta">7. Hasta qué día se muestra (opcional)</label><input type="date" id="adhasta" value="${esc(a.hasta)}" min="${today()}">
 <p class="zh" style="margin:4px 0 0">Si lo deja vacío, el anuncio se queda hasta que usted lo pause o lo quite.</p>
 <div class="zpv"><div style="font:800 12px system-ui;color:#555;margin-bottom:8px">Así se verá:</div><div id="adpv"></div></div>
 <div class="zmsg ze" id="admsg"></div>
 <div class="zrow" style="margin-top:10px"><button type="button" class="zbtn zpri" id="adsave">Guardar anuncio</button><button type="button" class="zbtn" id="adback">Cancelar</button></div></div>`;
 const q=s=>ov.querySelector(s),pv=()=>{q('#adpv').innerHTML=prevHTML(a)};pv();
 q('#adx').onclick=cerrar;q('#adback').onclick=()=>{MSG='';viewList()};
 q('#adh').oninput=e=>{a.h=e.target.value;pv()};q('#add').oninput=e=>{a.d=e.target.value;pv()};q('#adx2').oninput=e=>{a.x=e.target.value;q('#adcnt').textContent=a.x.length+' / 600 letras';pv()};
 q('#adhasta').onchange=e=>{a.hasta=e.target.value};
 q('#adb').onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;a.b=b.dataset.b;q('#adb').querySelectorAll('.zchip').forEach(x=>x.classList.toggle('zon',x===b));pv()};
 q('#adc').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;a.c=b.dataset.c;q('#adc').querySelectorAll('.zsw').forEach(x=>x.classList.toggle('zon',x===b));pv()};
 const inp=q('#adq'),res=q('#adres');
 inp.oninput=()=>{const v=H.norm(inp.value.trim());a.t=inp.value;
  if(v.length<2){res.hidden=true;pv();return}
  const m=H.cards().filter(c=>H.norm(c.t).includes(v)).slice(0,8);
  res.hidden=!m.length;res.innerHTML=m.map((c,i)=>`<button type="button" data-k="${i}">${c.im?`<img src="${esc(c.im)}" alt="">`:''}<span>${esc(c.t)}</span></button>`).join('');
  res.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const c=m[+b.dataset.k];a.t=c.t;inp.value=c.t;res.hidden=true;if(!a.h){a.h=c.t;q('#adh').value=c.t}pv()};pv()};
 q('#adsave').onclick=async()=>{
  const e=q('#admsg');a.h=(a.h||'').trim();
  if(!a.h){e.textContent='Escriba el título grande del anuncio.';return}
  const o={id:a.id,t:(a.t||'').trim(),d:(a.d||'').trim(),h:a.h,x:(a.x||'').trim(),b:a.b||'',c:colOk(a.c),hasta:a.hasta||'',pausa:!!a.pausa};
  const i=LIST.findIndex(x=>x.id===o.id),L=LIST.slice();if(i>=0)L[i]=o;else L.unshift(o);
  q('#adsave').disabled=true;e.className='zmsg zg';e.textContent='Guardando…';
  const ok=await guardar(L,'Anuncio guardado. Ya se ve en el catálogo.');
  if(ok){viewList()}else{q('#adsave').disabled=false;e.className='zmsg ze';e.textContent=MSG.replace(/^!/,'')}}}

async function guardar(L,okMsg){
 if(BUSY)return false;BUSY=true;
 try{
  await setDoc(doc(db,'cambios','anuncios'),{list:L,por:(auth.currentUser&&auth.currentUser.email)||'',v:Date.now()});
  LIST=L;H.set(L);MSG=okMsg;return true;
 }catch(er){
  const c=er&&er.code||'';
  MSG='!'+(c==='permission-denied'?'Firebase no dejó guardar (permiso). Avise a Claude: hay que actualizar las reglas de Firestore.':'No se pudo guardar. Revise su internet e intente de nuevo.');
  return false;
 }finally{BUSY=false}}

function abrir(){LIST=H.get().map(a=>Object.assign({id:uid()},a));MSG='';ov.hidden=false;document.body.style.overflow='hidden';viewList();ov.scrollTop=0}
function cerrar(){ov.hidden=true;document.body.style.overflow=''}
bt.onclick=abrir;
if(/[?&]anuncios\b/.test(location.search))abrir();
ov.addEventListener('click',e=>{if(e.target===ov)cerrar()});
}
