import {rooms,stories,shelf} from './content.js';
import {createPrism, reduced} from './prism.js';
import {chime, playback} from './audio.js';
import {basketball, enableLook} from './motion.js';

const $=s=>document.querySelector(s);
const dialog=$('#detail'), page=$('#page');
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.addEventListener('close',()=>{page.replaceChildren()});
const arrow='<span aria-hidden="true"> ↗</span>';
function story(key,i,turn=0){
  const entry=stories[key][i], title=rooms[key].tabs[i];
  const link=entry.link?'<a href="'+entry.link[1]+'" target="_blank" rel="noopener noreferrer">'+entry.link[0]+arrow+'</a>':
    entry.inside?'<a href="#'+entry.inside[0]+'">'+entry.inside[1]+arrow+'</a>':'';
  page.innerHTML='<small>'+rooms[key].name+'　/　'+title+'</small><h2 id="detail-title">'+entry.title+'</h2>'+
    (entry.image?'<img src="./assets/'+entry.image+'.webp" alt="'+entry.title+'">':'')+
    entry.text.map(p=>'<p>'+p+'</p>').join('')+link+
    '<footer><button aria-label="上一页">←</button><span>'+(i+1)+' / '+stories[key].length+'</span><button aria-label="下一页">→</button></footer>';
  const move=dir=>story(key,(i+dir+stories[key].length)%stories[key].length,dir);
  let touch;
  page.onpointerdown=e=>{
    if(e.pointerType==='touch') touch=[e.clientX,e.clientY];
  };
  page.onpointerup=e=>{
    if(!touch || e.pointerType!=='touch')return;
    const dx=e.clientX-touch[0],dy=e.clientY-touch[1];
    touch=null;
    if(Math.abs(dx)>60 && Math.abs(dx)>2*Math.abs(dy))move(dx<0?1:-1);
  };
  page.onpointercancel=()=>{touch=null};
  page.querySelector('footer button').onclick=()=>move(-1);
  page.querySelector('footer button:last-child').onclick=()=>move(1);
  dialog.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
  };
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  if(turn && !reduced()) page.animate([{transform:'perspective(720px) rotateY('+turn*19+'deg)',opacity:0},{transform:'none',opacity:1}],{duration:320});
  chime(.77+i*.12);
}

function hotspot(label,box,click,cls=''){
  const b=document.createElement('button');
  b.className='hot '+cls;
  b.setAttribute('aria-label',label);
  b.dataset.hint=label;
  const [x,y,w,h]=box;
  Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
  b.onclick=click;
  $('#set').append(b);
  return b;
}
function gesture(node,move,finish){
  let start=null,suppress=false;
  node.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary)return;
    suppress=false;start={x:e.clientX,y:e.clientY,t:e.timeStamp};
    node.setPointerCapture(e.pointerId);
  });
  node.addEventListener('pointermove',e=>{
    if(!start)return;
    const x=e.clientX-start.x,y=e.clientY-start.y;
    if(Math.abs(x)+Math.abs(y)>6)suppress=true;
    if(suppress)move(x,y);
  });
  node.addEventListener('pointerup',e=>{
    if(start&&suppress)finish(e.clientX-start.x,e.clientY-start.y,e.timeStamp-start.t);
    start=null;
  });
  node.addEventListener('pointercancel',()=>{if(start&&suppress)finish(0,0,0);start=null});
  node.addEventListener('click',e=>{if(suppress&&e.detail){e.stopImmediatePropagation();suppress=false}},true);
}

function title(kicker,heading,action,onClick){
  $('#copy').innerHTML='<div class="kicker">'+kicker+'</div><h1>'+heading+'</h1><button class="action">'+action+arrow+'</button>';
  $('#copy .action').onclick=onClick;
}

function gallery(onRead) {
  const stage=hotspot('拖动旋转模型',[31,16,62,68],onRead,'stage');
  stage.innerHTML='<span class="maquette glass"><img alt="" class="still" src="./assets/prism/life.webp"><canvas aria-hidden="true"></canvas></span><span class="rotate">⟵　拖动旋转　⟶</span>';
  const model=createPrism(stage.querySelector('.glass'));
  model.set('life');
  let angle=0;
  gesture(stage,dx=>model.turn(angle+dx/stage.clientWidth*4),(dx,dy,dt)=>{
    angle+=dx/stage.clientWidth*4+Math.max(-.65,Math.min(.65,dx/Math.max(dt,1)*.4));
    model.turn(angle);
    chime(.72);
  });
  stage.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      angle+=e.key==='ArrowLeft'?-.35:.35;model.turn(angle);
    }
  };
  return ()=>model.destroy();
}

function player(read,signal) {
  const controls=document.createElement('div');
  controls.className='player';
  controls.innerHTML='<button id="previous" aria-label="上一曲"><svg viewBox="0 0 24 24"><path d="M4 4h3v16H4zM20 4v16L8 12Z"/></svg></button>'+
    '<button id="play" aria-label="播放音乐" aria-pressed="false"><svg viewBox="0 0 24 24"><path class="start" d="M6 3v18l15-9Z"/><path class="pause" d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg></button>'+
    '<button id="next" aria-label="下一曲"><svg viewBox="0 0 24 24"><path d="M17 4h3v16h-3zM4 4v16l12-8Z"/></svg></button>'+
    '<input type="range" min="0" max="100" step=".1" value="0" aria-label="播放进度" id="time">';
  $('#copy').innerHTML='<div class="kicker">SIDE A</div><h1 id="track">OFF COURT</h1>';
  $('#room').append(controls);
  $('#previous').onclick=()=>playback(-1);
  $('#next').onclick=()=>playback(1);
  $('#time').oninput=e=>playback('seek',+e.target.value);
  $('#play').onclick=()=>playback('toggle');
  hotspot('播放或暂停唱片',[34.5,17,29,36],()=>playback('toggle'),'album');
  hotspot('换一张唱片',[22,58,54,14],()=>playback(1));
  hotspot('欧文的球衣',[86,10,11,36],()=>read(1));
  hotspot('电影',[94,48,6,12],()=>read(2));
  hotspot('相机与相册',[27,84,33,16],()=>read(3));
  const ball=hotspot('拍一下或拖动篮球',[79.3,73.7,5.8,10.4],null,'ball');
  ball.innerHTML='<span></span>';
  basketball(ball,signal);
  return ()=>controls.remove();
}

function indexFile(signal) {
  const file=hotspot('翻到下一张',[27,39,43,51],()=>change(1),'file');
  const card=document.createElement('a');
  card.draggable=false;
  card.target='_blank';card.rel='noopener noreferrer';card.className='paper';
  $('#set').append(card);
  const prev=hotspot('上一张',[26.6,51,8,29],()=>change(-1),'wheel');
  const next=hotspot('下一张',[61.6,51,8,29],()=>change(1),'wheel');
  const buttons=document.createElement('div');
  buttons.className='file-buttons';
  buttons.innerHTML='<button aria-label="上一项">←</button><span></span><button aria-label="下一项">→</button>';
  $('#room').append(buttons);
  buttons.firstChild.onclick=()=>change(-1);
  buttons.lastChild.onclick=()=>change(1);
  let category=0,position=0;
  const verbs=['访问网站','查看项目','打开工具','打开链接'];
  function show(dir){
    const [name,url]=shelf[category][position];
    card.href=url;card.innerHTML=name+arrow;
    card.setAttribute('aria-label','打开 '+name);
    buttons.children[1].textContent=(position+1)+' / '+shelf[category].length;
    $('#copy').innerHTML='<div class="kicker">收藏索引</div><h1>'+rooms.collection.tabs[category]+'</h1>'+
      '<a class="action" target="_blank" rel="noopener noreferrer" href="'+url+'">'+verbs[category]+arrow+'</a>';
    if(!reduced() && dir)card.animate([{transform:'perspective(480px) rotateX('+dir*85+'deg)'},{transform:'perspective(480px) rotateX(0)'}],{duration:330,easing:'ease-out'});
  }
  function change(dir){
    const n=shelf[category].length;
    position=(position+n+dir)%n;
    chime(1+position*.11);
    show(dir);
  }
  let last=-Infinity;
  $('#room').addEventListener('wheel',e=>{
    if(e.ctrlKey||Math.abs(e.deltaY)<3 || e.timeStamp-last<300)return;
    last=e.timeStamp;change(Math.sign(e.deltaY));
  },{signal});
  window.addEventListener('keydown',e=>{
    if(['ArrowRight','ArrowDown'].includes(e.key))change(1);
    if(['ArrowLeft','ArrowUp'].includes(e.key))change(-1);
  },{signal});
  for(const area of [file,card,prev,next])gesture(area,(x,y)=>{
    if(!reduced())card.style.transform='perspective(480px) rotateX('+Math.max(-68,Math.min(68,-y*.65))+'deg)';
  },(x,y)=>{
    card.style.transform='';
    const delta=Math.abs(x)>Math.abs(y)?x:y;
    if(Math.abs(delta)>18) change(delta<0?1:-1);
  });
  show(0);
  return {choose(i){
    if(i===category)return change(1);
    position=0;category=i;show(1);chime(1.2);
  },close(){buttons.remove()}};
}

export function openRoom(key) {
  const controller=new AbortController();
  const {signal}=controller;
  const read=i=>story(key,i);
  const tabs=$('#tabs'), set=$('#set');
  tabs.replaceChildren();set.replaceChildren();$('#copy').replaceChildren();
  let dispose,choose=read;
  if(key==='about'){
    title('你好，我是','毛昱翔','认识我',()=>read(0));
    hotspot('认识我',[42,41,42,26],()=>read(0));
    const mail=hotspot('联系方式',[25.7,79,17,14.5],()=>read(1),'mail');
    mail.innerHTML='<span>联系我 ↗</span>';
    hotspot('我的生活',[3,73,21,26],()=>location.hash='life');
  } else if(key==='tech'){
    title('网站开发','技术栈','探索工作台',()=>read(0));
    hotspot('技术栈',[58.6,36,35,23],()=>read(0));
    hotspot('学习经历',[54,8,27,13],()=>read(1));
    hotspot('开关台灯',[50,21,9,13],()=>set.classList.toggle('dim'));
  } else if(key==='work'){
    title('<b>01</b> ─────','个人网站','查看项目',()=>read(0));
    $('#copy h1').insertAdjacentHTML('afterend','<p>交互设计　/　进行中</p>');
    dispose=gallery(()=>read(0));
    hotspot('查看手稿',[85,24,13,26],()=>read(1));
    hotspot('查看手稿',[0,76,20,20],()=>read(1));
  } else if(key==='life'){
    dispose=player(read,signal);
  } else if(key==='notes'){
    const note=i=>{
      const item=stories.notes[i];
      title(item.kicker+' ──',i===0?'从一扇门<br>到一根玻璃柱':item.title,'翻开手记',()=>read(i));
      book.onclick=()=>read(i);
    };
    const book=hotspot('翻开手记',[39,65,51,31],()=>read(0));
    hotspot('开关台灯',[55,34,20,22],()=>set.classList.toggle('dim'));
    hotspot('阅读笔记',[0,62,26,24],()=>read(1));
    choose=i=>{note(i);read(i)};note(0);
  } else {
    const file=indexFile(signal);
    choose=file.choose;dispose=file.close;
  }
  rooms[key].tabs.forEach((label,i)=>{
    const b=document.createElement('button');b.textContent=label;
    b.setAttribute('aria-pressed',String(i===0));
    b.onclick=()=>{
      for(const t of tabs.children)t.setAttribute('aria-pressed',String(t===b));
      choose(i);
    };
    tabs.append(b);
  });
  enableLook(set,signal);
  return ()=>{controller.abort();dispose?.();set.classList.remove('dim')};
}
