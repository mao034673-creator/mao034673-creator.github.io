import {rooms} from './content.js';
import {createCarousel, reduced} from './prism.js';
import {ambience, chime, stopPlayer} from './audio.js';
import {openRoom} from './rooms.js';

const $ = s=>document.querySelector(s);
const home=$('#home'), room=$('#room'), glass=$('#glass'), dock=$('#dock'), back=$('#back');
const prism=createCarousel(glass);
const names=Object.keys(rooms);
let current, inside=false, closeRoom, revision=0;
const enter=()=>{location.hash=current};
const homeHash=()=> '#home/'+current;
const detail=$('#detail');
function goBack(){
  if(detail.open) return detail.close();
  if(history.state?.fromHome) history.back();
  else location.replace(homeHash());
}
back.onclick=goBack;
$('#enter').onclick=enter;
glass.onclick=enter;
$('.brand').onclick=e=>{
  e.preventDefault();
  if(inside) goBack();
  else select('life');
};
for (const [key,entry] of Object.entries(rooms)) {
  const b=document.createElement('button');
  b.type='button';
  b.dataset.room=key;
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+entry.icon+'"/></svg><span>'+entry.name+'</span>';
  b.onclick=()=>select(key);
  dock.append(b);
}

// Measure all six centres together before updating the spring widths.
const desktopDock=matchMedia('(hover:hover) and (pointer:fine)');
const icons=Array.from(dock.children,button=>({button,size:0,speed:0}));
// Reserve the full magnified footprint so labels never flip mid-spring.
function positionLabels(){
  if(!desktopDock.matches || home.hidden) return;
  const bounds=dock.getBoundingClientRect();
  const entry=$('#enter').getBoundingClientRect();
  const below=innerHeight-bounds.bottom>=33;
  const center=bounds.left+bounds.width/2;
  icons.forEach(({button},index)=>{
    const right=center+((index-(icons.length-1)/2)*.88+.5)*bounds.height+48;
    const collides=right>entry.left-6;
    button.classList.toggle('below',collides && below);
    button.classList.toggle('overlap',collides && !below);
  });
}
new ResizeObserver(positionLabels).observe(home);
desktopDock.addEventListener('change',positionLabels);
let pointerX=null, dockFrame=0, lastTick=0;
function animateDock(now){
  const dt=Math.max(0,Math.min((now-lastTick)/1000,.032));
  lastTick=now;
  const radius=dock.clientHeight*2.15;
  const targets=icons.map(({button})=>{
    if(pointerX===null || !radius) return 0;
    const rect=button.getBoundingClientRect();
    const distance=Math.abs(pointerX-rect.left-rect.width/2);
    return .5+.5*Math.cos(Math.PI*Math.min(1,distance/radius));
  });
  let moving=false;
  icons.forEach((icon,i)=>{
    // Small substeps keep the spring stable on slower displays.
    for(let step=0;step<4;step++){
      icon.speed+=(570*(targets[i]-icon.size)-36*icon.speed)*dt/4;
      icon.size+=icon.speed*dt/4;
    }
    if(Math.abs(targets[i]-icon.size)+Math.abs(icon.speed)<.002){
      icon.size=targets[i];
      icon.speed=0;
    }else moving=true;
    icon.button.style.setProperty('--zoom',Math.max(0,icon.size).toFixed(4));
  });
  dockFrame=moving?requestAnimationFrame(animateDock):0;
}
function aimDock(x){
  pointerX=desktopDock.matches && !reduced()?x:null;
  if(!dockFrame){
    lastTick=performance.now();
    dockFrame=requestAnimationFrame(animateDock);
  }
}
dock.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')aimDock(e.clientX)});
dock.addEventListener('pointerleave',()=>aimDock(null));
dock.addEventListener('pointercancel',()=>aimDock(null));
window.addEventListener('blur',()=>aimDock(null));
desktopDock.addEventListener('change',()=>aimDock(null));
function display(key,dir){
  current=key;
  prism.set(key,dir);
  for(const b of dock.children) b.setAttribute('aria-pressed',String(key===b.dataset.room));
  glass.setAttribute('aria-label','进入'+rooms[key].name);
  $('#announce').textContent='当前房间，'+rooms[key].name;
}
function select(key,dir=Math.sign(names.indexOf(key)-names.indexOf(current))){
  if(!inside && current!==key){
    display(key,dir);
    chime(.9+names.indexOf(key)*.12);
    history.replaceState(null,'',homeHash());
  }
}
function next(step){
  select(names[(names.indexOf(current)+step+names.length)%names.length],step);
}

async function route(){
  const ticket=++revision;
  const [,part,preview]=location.hash.match(/^#([a-z]+)(?:\/([a-z]+))?$/)||[];
  const target=names.includes(part);
  const key=target?part:names.includes(preview)?preview:'life';
  const wasIn=inside, old=current;
  const roomImage='./assets/'+(key==='work'?'gallery':key)+'.webp';
  if (detail.open) detail.close();
  if(target){
    const image=new Image();
    image.src=roomImage;
    home.classList.add('loading');
    await image.decode().catch(()=>{});
  }
  if(ticket!==revision)return;
  home.classList.remove('loading');
  if(closeRoom)closeRoom();
  stopPlayer();
  closeRoom=null;
  display(key,0);
  inside=target;
  if(target && !wasIn && old) history.replaceState({fromHome:true},'');
  if(target && wasIn && history.state===null) history.replaceState({fromHome:false},'');
  const update=()=>{
    document.title=target?rooms[key].name+' · 毛昱翔 MAO':'MAO · 毛昱翔';
    document.body.dataset.scene=inside?key:'home';
    document.body.classList.toggle('dark',!inside||!!rooms[key].dark);
    $('#room-name').textContent=inside?rooms[key].name:'';
    home.hidden=inside;
    back.hidden=room.hidden=!inside;
    ambience(inside?key:'home');
    if(inside){
      room.setAttribute('aria-label',rooms[key].name);
      $('#set').style.backgroundImage='url("'+roomImage+'")';
      room.style.setProperty('--focus',rooms[key].focus+'%');
      closeRoom=openRoom(key);
      back.focus({preventScroll:true});
    }else if(wasIn){
      $('#set').replaceChildren();
      $('#copy').replaceChildren();
      glass.focus({preventScroll:true});
    }
  };
  if(target && !wasIn && old && !reduced()){
    const zoom=home.animate([
      {transform:'scale(1)',opacity:1},
      {transform:'scale(1.13)',opacity:1,offset:.45},
      {transform:'scale(2.4)',opacity:.16}
    ],{duration:440,easing:'ease-in'});
    await zoom.finished.catch(()=>{});
    if(ticket!==revision)return;
  }
  update();
  if(old && (target||wasIn) && !reduced()){
    const scene=target?room:home;
    scene.getAnimations().forEach(a=>a.cancel());
    scene.animate([
      {opacity:.4, transform:target?'scale(.94)':'scale(1.35)',filter:'blur(7px)'},
      {opacity:1, transform:'scale(1)',filter:'blur(0)'}
    ],{duration:590,easing:'cubic-bezier(.2,.74,.16,1)'});
    chime(target?1.33:.7);
  }
}
window.addEventListener('hashchange',route);
window.addEventListener('keydown',e=>{
  if(detail.open||e.altKey||e.metaKey||e.ctrlKey||e.target.type==='range')return;
  if(inside){
    if(e.key==='Escape')goBack();
    return;
  }
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    next(e.key==='ArrowRight'?1:-1);
    if (dock.contains(document.activeElement)) dock.querySelector('[aria-pressed=true]').focus();
  }
  if(e.key==='Enter' && (e.target===document.body || e.target.getAttribute('aria-pressed')==='true' && dock.contains(e.target))){
    e.preventDefault();enter();
  }
});

// Use pointer capture so the glass continues to respond outside its silhouette.
let drag=null;
function focusGlass(e){
  if(drag || e.pointerType!=='mouse' || reduced()) return;
  const rect=glass.getBoundingClientRect();
  const x=(e.clientX-rect.left)/rect.width;
  const y=(e.clientY-rect.top)/rect.height;
  // Ignore the sky and grass in the transparent corners of the button.
  const edge=Math.abs(x-.255)/(x < .255 ? .255 : .745);
  if(x<0 || x>1 || y<.09*edge || y>1-.03*edge) return prism.turn(0);
  prism.turn((x-.5)*.19,[x,y,1]);
}
glass.addEventListener('pointermove',focusGlass);
glass.addEventListener('pointerleave',()=>{if(!drag)prism.turn(0)});
window.addEventListener('blur',()=>{if(!drag)prism.turn(0)});
home.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0 || e.target.closest('#dock,#enter'))return;
  drag={x:e.clientX, y:e.clientY, id:e.pointerId, time:e.timeStamp};
});
home.addEventListener('pointermove',e=>{
  if(drag && e.pointerId===drag.id){
    const dx=e.clientX-drag.x;
    if(Math.abs(dx)>7){
      drag.moved=true;
      if(!home.hasPointerCapture(e.pointerId))home.setPointerCapture(e.pointerId);
    }
    if(!reduced())prism.turn(Math.max(-.74,Math.min(.74,dx/300)));
  }
});
home.addEventListener('pointerup',e=>{
  if(!drag || drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x;
  if(drag.moved && Math.abs(dx)>Math.abs(e.clientY-drag.y) && (Math.abs(dx)>48||Math.abs(dx)/(e.timeStamp-drag.time)>.45)) next(dx>0?-1:1);
  drag=null;
  prism.turn(0);
});
home.addEventListener('pointercancel',()=>{drag=null;prism.turn(0)});
route();
