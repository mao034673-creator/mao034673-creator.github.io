// Each pair of triangles is a glass face. The two photographic views meet at
// the front bevel. The same geometry is used on the hill and the scale model.
const vertex = `
attribute vec2 corner;
attribute vec2 uv;
attribute vec2 local;
varying vec2 screenUV;
varying vec2 tex;
varying vec2 face;
void main(){
  tex = uv;
  face = local;
  screenUV = vec2(.5+corner.x/1.68,.5-corner.y*.5155);
  gl_Position = vec4(corner, 0., 1.);
}`;
const fragment = `
precision highp float;
varying vec2 screenUV;
varying vec2 tex;
varying vec2 face;
uniform sampler2D surface;
uniform float edgeLight;
uniform float glint;
uniform float bend;
uniform vec3 lens;
void main(){
  vec2 offset = vec2(bend*sin(face.x*3.14159)*(.5-face.y),0.);
  vec3 color = texture2D(surface, tex+offset).rgb;
  if(lens.z>0.){
    // Measure radius in column widths, keeping the lens round across both faces.
    vec2 delta = (screenUV-lens.xy)*vec2(1.,1.852);
    float radius = length(delta);
    float falloff = lens.z*(1.-smoothstep(.02,.49,radius));
    vec2 radial = delta*vec2(1.,.54);
    vec2 refracted = tex-falloff*radial*.17;
    vec2 split = falloff*(radial*.054+vec2(.003,.0007));
    color = vec3(texture2D(surface,refracted+split).r,
                 texture2D(surface,refracted).g,
                 texture2D(surface,refracted-split).b);
    color += vec3(.045,.06,.075)*falloff;
  }
  float shine = smoothstep(.86,1.,1.-abs(face.x - glint + face.y*.18));
  float edge = 1.-smoothstep(.001,.008,min(min(face.x,1.-face.x), face.y));
  color = mix(color, vec3(.91,.97,1.), edgeLight + .45*edge + .11*shine);
  gl_FragColor = vec4(color, 1.);
}`;

const motion = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => motion.matches;
export const imageUrl = name => './assets/prism/' + name + '.webp';
const loaded = new Map();
function load(name) {
  if (!loaded.has(name)) {
    const img = new Image();
    img.src = imageUrl(name);
    loaded.set(name, img.decode().then(() => img).catch(() => {
      loaded.delete(name);
      return null;
    }));
  }
  return loaded.get(name);
}

function renderer(canvas) {
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true});
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  ['corner','uv','local'].forEach((attr,i)=>{
    const loc = gl.getAttribLocation(program,attr);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,2,gl.FLOAT,false,24,i*8);
  });
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  for (const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const light = gl.getUniformLocation(program,'edgeLight');
  const glint = gl.getUniformLocation(program,'glint');
  const bend = gl.getUniformLocation(program,'bend');
  const lens = gl.getUniformLocation(program,'lens');
  const corners = [[-.5,-.245],[-.245,.5],[.5,.245],[.245,-.5]];
  const vertices = new Float32Array(24);
  let current;
  return {
    draw(img,angle,highlight,travel,optics) {
      gl.uniform3fv(lens,optics);
      const pitch=(optics[1]-.5)*optics[2]*.085;
      gl.uniform1f(bend,travel*.055);
      if (current !== img) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
        current = img;
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const points = corners.map(([x,z])=> {
        const X = x*cos + z*sin, Z = z*cos - x*sin;
        const distance = Math.min(1, (.5-Z) * (X < -.25 ? 1.36 : 3.96));
        return {x:X*1.68, top:.965-.16*distance+pitch*Z, bottom:-.975+.05*distance+pitch*Z};
      });
      for(let i=0;i<4;i++){
        const start=points[i], end=points[(i+1)%4];
        if (end.x<=start.x) continue; // back face
        const wide = i%2===1;
        for(let j=0;j<4;j++) {
          const u=j%2, v=j>>1, p=u?end:start;
          const ridge=wide ? !u : u;
          const texU=ridge ? .256 : (u ? .994 : .008);
          const texV=v ? (ridge ? .998 : .975) : (ridge ? .006 : .091);
          vertices.set([p.x, v?p.bottom:p.top,texU,texV,u,v],j*6);
        }
        gl.uniform1f(light,Math.max(0,.13-.13*(end.x-start.x)));
        gl.uniform1f(glint,highlight + (wide?0:.25));
        gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
    },
    destroy() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    }
  };
}

export function createPrism(element) {
  const still=element.querySelector('img'), canvas=element.querySelector('canvas');
  let engine=renderer(canvas);
  const optics=new Float32Array([.5,.5,0]);
  let focus=null;
  let active, request=0, frame, desired=0, angle=0, speed=0, last=0, travel=0;
  const draw=()=>{
    if(!active) return;
    if(engine){
      engine.draw(active,angle,Math.min(1.6,Math.abs(speed)*.21+angle*1.25+Math.abs(travel)*1.55)-.12,travel,optics);
      element.classList.add('rendered');
    } else {
      still.style.transform = 'perspective(900px) rotateY('+Math.sin(angle)*28+'deg)';
    }
  };
  function update(now) {
    const dt=Math.max(0,Math.min(.032,(now-last)/1000));
    last=now;
    speed+=(185*(desired-angle)-23*speed)*dt;
    angle+=speed*dt;
    let settling=false;
    for(let i=0;i<3;i++){
      const target=focus ? focus[i] : (i===2?0:optics[i]);
      const diff=target-optics[i];
      if(Math.abs(diff)<.0005) optics[i]=target;
      else {
        optics[i]+=diff*(1-Math.exp(-dt*(focus?19:14)));
        settling=true;
      }
    }
    if(!settling && Math.abs(angle-desired)+Math.abs(speed)<.001) {
      angle=desired;
      speed=0;
      frame=0;
    } else frame=requestAnimationFrame(update);
    draw();
  }
  function aim(value,point=null) {
    if(point && !optics[2]) optics.set(point.slice(0,2));
    focus=point;
    desired=value;
    if(!frame){
      last=performance.now();
      frame=requestAnimationFrame(update);
    }
  }
  const observer=new ResizeObserver(()=>{
    if(!canvas.clientWidth) return;
    const scale=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.round(canvas.clientWidth*scale);
    canvas.height=Math.round(canvas.clientHeight*scale);
    draw();
  });
  observer.observe(element);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    element.classList.remove('rendered');
    engine=null;
  });
  canvas.addEventListener('webglcontextrestored',()=>{engine=renderer(canvas); draw()});
  function pose(img,yaw,arc=0) {
    cancelAnimationFrame(frame);
    focus=null;
    optics[2]=0;
    frame=speed=0;
    angle=desired=yaw;
    travel=arc;
    if(active!==img) {
      active=img;
      still.src=img.src;
    }
    draw();
  }
  return {
    pose,
    get angle(){return angle},
    async set(name) {
      const ticket=++request;
      const img=await load(name);
      if(img && ticket===request) pose(img,0);
    },
    turn:aim,
    destroy(){request++;observer.disconnect();cancelAnimationFrame(frame);engine?.destroy()}
  };
}

const smooth = value => {
  const t=Math.max(0,Math.min(1,value));
  return t*t*(3-2*t);
};

// Two reusable slots cover the visible sector of the ring.
export function createCarousel(button) {
  const body=button.querySelector('.glass');
  const ground=button.parentElement.querySelector('.ground');
  const twin=button.appendChild(body.cloneNode(true));
  const shade=button.parentElement.insertBefore(ground.cloneNode(true),button);
  const make=(node,shadow)=>({node,shadow,model:createPrism(node)});
  let front=make(body,ground), rear=make(twin,shade);
  let current, flight, queued, ticket=0, frame, hover=0;
  let point=null;
  function hide(slot) {
    slot.node.style.visibility=slot.shadow.style.visibility='hidden';
    slot.node.style.pointerEvents='none';
  }
  hide(rear);

  function place(slot,img,arc,lift,opacity,yaw) {
    // Perspective projection, pivoting around the base of each column.
    const theta=arc*1.58;
    const scale=1/(1+1.28*(1-Math.cos(theta)));
    const x=Math.sin(theta)*scale*flight.radius;
    const y=-22*(1-scale);
    const {node,shadow,model}=slot;
    node.style.visibility=shadow.style.visibility='visible';
    node.style.opacity=opacity;
    node.style.pointerEvents=opacity>.45?'auto':'none';
    node.style.zIndex=Math.round(100*scale);
    node.style.transform=`translate(${x}%,${y-lift*scale}%) scale(${scale}) rotate(${arc*7}deg)`;
    node.style.setProperty('--fade',(94+Math.min(5.9,lift*2))+'%');
    shadow.style.transform=`translate(${x+lift*.48}%,${y}%) scale(${scale})`;
    shadow.style.opacity=opacity*(1-lift*.06);
    shadow.style.setProperty('--contact',1-smooth(lift/4));
    model.pose(img,yaw-arc*.38,arc);
  }
  function settle(img) {
    cancelAnimationFrame(frame);
    flight=queued=null;
    current=img;
    hide(rear);
    front.node.removeAttribute('style');
    front.shadow.removeAttribute('style');
    front.model.pose(img,hover);
    if(point) front.model.turn(hover,point);
  }
  function start(img,dir) {
    flight={img,dir,elapsed:0,last:performance.now(),yaw:front.model.angle,
      radius:Math.min(203,innerWidth/button.offsetWidth*42)};
    frame=requestAnimationFrame(tick);
  }
  function tick(now) {
    const f=flight;
    f.elapsed+=Math.max(0,now-f.last)*(f.reverse?-1:queued?3:1);
    f.last=now;
    const t=f.elapsed/1200;
    if(f.reverse && t<=0) return settle(current);
    if(t>=1 || reduced()) {
      const next=queued;
      [front,rear]=[rear,front];
      settle(f.img);
      if(next && next.img!==current) {
        if(reduced()) settle(next.img);
        else start(next.img,next.dir);
      }
      return;
    }
    const away=smooth((t-.11)/.58);
    const approach=smooth((t-.26)/.58);
    const rise=6.4*smooth(t/.18);
    const landing=6.4*(1-smooth((t-.79)/.13))+.58*Math.sin(Math.PI*smooth((t-.92)/.08));
    place(front,current,-f.dir*away,rise,1-smooth((away-.54)/.46),f.yaw*(1-away));
    place(rear,f.img,f.dir*(1-approach),landing,smooth(approach/.46),hover*approach);
    frame=requestAnimationFrame(tick);
  }
  return {
    turn(value,target=null) {
      hover=value;
      point=target;
      if(!flight) front.model.turn(value,point);
    },
    async set(name,dir) {
      const id=++ticket;
      queued=null;
      const img=await load(name);
      if(!img || id!==ticket) return;
      if(!current || !dir || reduced()) return settle(img);
      if(!flight) {
        if(current!==img) start(img,dir);
      } else if(img===current || img===flight.img) {
        flight.reverse=img===current;
      } else if(flight.elapsed<300 && (flight.dir===dir || flight.elapsed<132)) {
        // Before the new face appears, replace its destination directly.
        flight.reverse=false;
        flight.img=img;
        flight.dir=dir;
      } else {
        flight.reverse=false;
        queued={img,dir};
      }
    }
  };
}
