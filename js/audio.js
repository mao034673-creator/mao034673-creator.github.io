// Original, generated sound. No external samples, no playback before a gesture.
export const tracks = [
  {title:'OFF COURT', root:146.83, beat:.39, notes:[0,7,12,16,14,7,11,4,2,9,14,19,16,12,7,4]},
  {title:'BLUE HOUR', root:130.81, beat:.53, notes:[4,11,14,19,23,19,14,11,2,9,12,16,19,16,12,7]},
  {title:'HILL SIDE', root:164.81, beat:.32, notes:[0,12,7,11,16,11,7,12,5,9,14,12,19,14,9,7]}
];
let ctx, master, bed, filter, timer, songBus, index=0, playing=false, enabled=false;
let beat=0,next,started,elapsed=0,location='home';
const duration=()=>tracks[index].beat*64;
const clock=()=>playing ? (elapsed+ctx.currentTime-started)%duration() : elapsed;
function refresh(){
  const control=document.querySelector('#audio');
  control.setAttribute('aria-pressed',String(enabled));
  control.setAttribute('aria-label',enabled?'关闭声音':'开启环境音');
  control.title=control.getAttribute('aria-label');
  const player=document.querySelector('#play');
  if(player){
    player.setAttribute('aria-label',playing?'暂停音乐':'播放音乐');
    player.setAttribute('aria-pressed',String(playing));
    document.querySelector('#track').textContent=tracks[index].title;
    document.body.classList.toggle('playing',playing);
  }
}
function tone(out,freq,length,level,t){
  const voice=ctx.createOscillator(), env=ctx.createGain();
  voice.frequency.value=freq;
  env.gain.setValueAtTime(0,t);
  env.gain.linearRampToValueAtTime(level,t+.018);
  env.gain.exponentialRampToValueAtTime(.0001,t+length);
  voice.connect(env).connect(out);
  voice.start(t);
  voice.stop(t+length+.01);
}
function init(){
  if(!ctx) {
    ctx=new AudioContext();
    master=ctx.createGain(); master.connect(ctx.destination);
    bed=ctx.createGain(); filter=ctx.createBiquadFilter();
    const source=ctx.createBufferSource();
    source.buffer=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate);
    const channel=source.buffer.getChannelData(0);
    for(let i=0;i<channel.length;i++) channel[i]=Math.random()*2-1;
    source.loop=true; source.connect(filter).connect(bed).connect(master);source.start();
    const gust=ctx.createOscillator(), depth=ctx.createGain();
    gust.frequency.value=.09;
    depth.gain.value=145;
    gust.connect(depth).connect(filter.frequency);gust.start();
    ambience(location);
  }
  ctx.resume();
  master.gain.setTargetAtTime(1,ctx.currentTime,.05);
  enabled=true;
}
export function ambience(place){
  location=place;
  if(!ctx)return;
  const t=ctx.currentTime;
  filter.frequency.setTargetAtTime(place==='notes'?3400:place==='home'?550:310,t,.3);
  bed.gain.setTargetAtTime(place==='notes'?.09:place==='home'?.075:.026,t,.3);
}
export function chime(pitch=1){
  if(enabled) tone(master,480*pitch,.32,.035,ctx.currentTime);
}
export function bounceSound(strength){
  if(!enabled)return;
  tone(master,89,.17,.22*strength,ctx.currentTime);
  tone(master,165,.065,.075*strength,ctx.currentTime);
}
function schedule(){
  const track=tracks[index];
  if(next<ctx.currentTime-.25){
    next=ctx.currentTime;
    beat=Math.floor(clock()/track.beat);
  }
  while(next<ctx.currentTime+.12) {
    const freq=track.root*2**(track.notes[beat%16]/12);
    if(beat%4===0) tone(songBus,freq/2,track.beat*5,.073,next);
    tone(songBus,freq,1.25,.095,next);
    tone(songBus,freq*2,.5,.021,next);
    beat++;
    next+=track.beat;
  }
  const slider=document.querySelector('#time');
  if(slider) slider.value=100*clock()/duration();
}
function pause(){
  if(!playing) return;
  elapsed=clock();
  playing=false;
  clearInterval(timer);
  const old=songBus;
  old.gain.setTargetAtTime(0,ctx.currentTime,.025);
  setTimeout(()=>old.disconnect(),350);
  refresh();
}
function play(){
  init();
  songBus=ctx.createGain();
  songBus.connect(master);
  started=ctx.currentTime; next=started;
  beat=Math.floor(elapsed/tracks[index].beat);
  playing=true;refresh();schedule();
  timer=setInterval(schedule,70);
}
export function playback(action,value) {
  if(action==='toggle') return playing?pause():play();
  pause();
  if(action==='seek') elapsed=value/100*duration();
  else {
    index=(index+action+tracks.length)%tracks.length;
    elapsed=0;
  }
  play();
}
export function stopPlayer(){
  pause();elapsed=0;index=0;
  document.body.classList.remove('playing');
}
const audioButton=document.querySelector('#audio');
if(!window.AudioContext) audioButton.hidden=true;
audioButton.onclick=()=>{
  if(enabled){
    pause();enabled=false;master.gain.setTargetAtTime(0,ctx.currentTime,.035);
    setTimeout(()=>{if(!enabled)ctx.suspend()},300);
  }else {init();chime()}
  refresh();
};
document.addEventListener('visibilitychange',()=>{
  if(!ctx || !enabled)return;
  if(document.hidden)ctx.suspend();else ctx.resume();
});
