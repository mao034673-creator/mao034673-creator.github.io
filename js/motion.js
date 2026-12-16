import {reduced} from './prism.js';
import {bounceSound} from './audio.js';

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));

// In portrait the camera may travel between the two edges of the photo.
// Keep the buttons on the same coordinate plane as the material they belong to.
export function enableLook(set,signal) {
  let start=null,travel,offset,shifted=false;
  const room=set.parentElement;
  const cue=document.createElement('div');
  cue.className='look-cue';
  cue.textContent='←　左右滑动探索房间　→';
  const place=x=>{
    offset=clamp(x,0,travel);
    set.style.setProperty('--position',offset/travel*100+'%');
    cue.hidden=true;
  };
  const reset=()=>{
    set.style.removeProperty('--position');
    travel=set.clientWidth-room.clientWidth;
    offset=parseFloat(getComputedStyle(set).getPropertyValue('--position'))*travel/100;
    if(travel>80 && room.clientWidth<=room.clientHeight)room.append(cue);
  };
  reset();
  window.addEventListener('resize',reset,{signal});
  signal.addEventListener('abort',()=>{
    cue.remove();set.style.removeProperty('--position');
  });
  set.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||travel<25||e.target.closest('.ball,.stage,.paper,.file,.wheel'))return;
    start={x:e.clientX,base:offset};shifted=false;
  },{signal});
  set.addEventListener('pointermove',e=>{
    if(!start||!e.isPrimary)return;
    const dx=e.clientX-start.x;
    if(Math.abs(dx)>7) {
      shifted=true;
      set.setPointerCapture(e.pointerId);
    }
    if(shifted)place(start.base-dx);
  },{signal});
  set.addEventListener('click',e=>{
    if(shifted && e.detail && !e.target.closest('.ball,.stage,.paper,.file,.wheel')){
      e.stopPropagation();e.preventDefault();
    }
    shifted=false;
  },{signal,capture:true});
  set.addEventListener('focusin',e=>{
    if(!e.target.matches(':focus-visible')||travel<25)return;
    const bounds=e.target.getBoundingClientRect();
    if(bounds.right<45||bounds.left>room.clientWidth-45) place(offset+bounds.left+bounds.width/2-room.clientWidth/2);
  },{signal});
  for(const type of ['pointercancel','pointerup','blur']) window.addEventListener(type,()=>{start=null},{signal});
}

// Coordinates and speeds in ball diameters and seconds. A 24 cm ball
// accelerates at about 41 diameters per second squared in Earth's gravity.
export function basketball(ball,signal) {
  const shadow=document.createElement('span');
  shadow.className='ball-shadow';
  ball.before(shadow);
  let x=0,y=0,vx=0,vy=0,start,frame,last,dragged=false;
  function draw(){
    ball.style.transform='translate('+x*100+'%,'+y*100+'%)';
    ball.firstChild.style.transform='rotate('+x*2+'rad)';
    shadow.style.transform='translateX('+x*100+'%) scale('+(1-y*.12)+')';
    shadow.style.opacity=.75/(1-y);
  }
  function step(now) {
    const dt=Math.min(.03,(now-last)/1000);
    last=now;
    vy+=41*dt; y+=vy*dt; x+=vx*dt;
    if(x< -5 || x>0) {x=clamp(x,-5,0);vx*=-.52}
    if(y< -4.9) {y=-4.9;vy=Math.abs(vy)*.6}
    if(y>=0) {
      y=0;
      if(vy>2)bounceSound(Math.min(1,vy/14));
      vy=vy>1.8?-vy*.64:0;
      vx*=.86;
    }
    draw();
    if(y<0||vy||Math.abs(vx)>.04)frame=requestAnimationFrame(step);
  }
  function run(){
    cancelAnimationFrame(frame);
    last=performance.now();frame=requestAnimationFrame(step);
  }
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame));
  ball.onpointerdown=e=>{
    if(!e.isPrimary)return;
    cancelAnimationFrame(frame);
    dragged=false;
    ball.setPointerCapture(e.pointerId);
    start={x:e.clientX,y:e.clientY,ox:x,oy:y,t:e.timeStamp,size:ball.offsetWidth};
  };
  ball.onpointermove=e=>{
    if(!start||!e.isPrimary)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!dragged && Math.hypot(dx,dy)<5)return;
    dragged=true;
    const px=x,py=y,dt=Math.max(10,e.timeStamp-start.t)/1000;
    x=clamp(start.ox+dx/start.size,-5,0);
    y=clamp(start.oy+dy/start.size,-4.9,0);
    vx=clamp((x-px)/dt,-10,10);
    vy=clamp((y-py)/dt,-17,17);
    start.t=e.timeStamp;
    draw();
  };
  ball.onpointercancel=ball.onpointerup=e=>{
    if(!start)return;
    if(e.timeStamp-start.t>85)vx=vy=0;
    start=null;
    if(dragged||e.type==='pointercancel')run();
  };
  ball.onclick=e=>{
    if(dragged&&e.detail)return;
    if(reduced()){bounceSound(.7);return}
    vy=-14;vx=0;run();
  };
}
