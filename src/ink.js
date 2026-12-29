// 흑백 사진에 손끝에서부터 수채화 물감처럼 색이 번진다.
// 셰이더 하나가 모든 사진을 그리고, 결과를 사진마다 얹은 얇은 캔버스에 옮긴다.
const DROPS = 6, SPREAD = 3.6, DRY = 1.6
const frag = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o; uniform sampler2D map; uniform vec2 fit, size; uniform vec4 drop[${DROPS}]; uniform float dry;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
float sm(vec2 p){ return vn(p)*.62+vn(p*2.1+5.)*.28+vn(p*4.3+9.)*.10; }
// 묽은 물감 한 겹. 돌려주는 값은 가장자리에서 안쪽으로 들어온 거리
float wash(vec2 p, float lag, float seed){
  vec2 w=vec2(sm(p*2.3+seed),sm(p*2.3+seed+40.))-.5; float lobes=sm(p*5.5+seed*2.)-.5, fine=fbm(p*17.+seed)-.48, f=-9.;
  for(int i=0;i<${DROPS};i++){ vec4 d=drop[i]; if(d.z<=0.) continue;
    float r=d.z*(1.-lag), k=min(1.,r*2.2); vec2 q=p-d.xy+w*.62*k;
    f=max(f,r-length(q)-(lobes*.26+fine*.035)*k); }
  return f; }
void main(){
  vec2 p=uv*size; float grain=vn(p*170.)*.55+vn(p*340.)*.45, damp=smoothstep(.42,.68,sm(p*3.1+71.));
  float a=0., rim=0., deep=0.;
  for(int l=0;l<3;l++){ float n=float(l), f=wash(p,n*.17,n*17.3+2.);
    float soft=mix(.006,.075,damp*(l==1?1.:.45));                      // 젖은 종이에서는 풀리고 마른 종이에서는 또렷하다
    float c=smoothstep(-soft*.4,soft,f+(grain-.5)*.012);
    rim+=c*exp(-max(f,0.)*mix(75.,22.,damp))*(1.-damp*.7)*(1.-.22*n);   // 테두리에 고이는 안료
    float body=smoothstep(0.,.42,f); deep=max(deep,body*(l==2?1.:.55));
    a=1.-(1.-a)*(1.-c*mix(.40+.10*n,1.,body*(l==2?1.:.35))); }
  vec2 t=(uv-.5)*fit+.5, run=(vec2(sm(p*4.+3.),sm(p*4.+23.))-.5)*.09*(1.-deep);
  vec3 sharp=texture(map,t).rgb, blur=textureLod(map,t+run,mix(5.2,0.,deep)).rgb;
  const vec3 Y=vec3(.2126,.7152,.0722); float L=dot(sharp,Y), W=dot(blur,Y);
  vec3 paint=mix(blur*min((L+.05)/(W+.05),2.2),sharp,deep);             // 밝기는 사진 그대로, 색만 번진다
  float pool=min(rim,1.)*(1.-deep);
  paint=mix(vec3(dot(paint,Y)),paint,1.+.18*pool)*(1.-pool*.34);
  paint+=(blur+.03)*(1.-deep)*(.10+.16*(sm(p*6.+90.)-.4));              // 어두운 곳에도 묽은 색이 비친다
  a*=mix(.86+.28*(grain-.35),1.,deep); a=clamp(a+pool*.28,0.,1.);
  float left=sm(p*2.6+53.)*.8+fbm(p*14.+8.)*.16+grain*.04;              // 마를 때는 얼룩을 남기며 옅어진다
  a*=mix(1.,smoothstep(dry*1.35-.42,dry*1.35,left)*(1.-smoothstep(.6,1.,dry)),step(.001,dry));
  o=vec4(clamp(paint,0.,1.)*a,a);
}`
const vert = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=vec2(p.x,1.-p.y); gl_Position=vec4(p*2.-1.,0,1); }`

let gl, prog, loc = {}, dead = false
function boot() {
  if (gl || dead) return !dead
  gl = document.createElement('canvas').getContext('webgl2', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })
  if (!gl) return !(dead = true)
  prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s) }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error('수채화 셰이더', gl.getProgramInfoLog(prog)); gl = null; return !(dead = true) }
  gl.canvas.addEventListener('webglcontextlost', () => { dead = true; for (const s of live) s.canvas.remove(); live.clear(); document.documentElement.classList.remove('ink') })
  gl.useProgram(prog)
  for (const n of ['fit', 'size', 'drop', 'dry']) loc[n] = gl.getUniformLocation(prog, n)
  return true
}

const live = new Set()
let raf = 0, last = 0
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now
  for (const s of live) step(s, dt)
  raf = live.size ? requestAnimationFrame(tick) : 0
}
function wake(s) { live.add(s); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } }

function step(s, dt) {
  s.dry = s.on ? Math.max(0, s.dry - dt * 2.5) : s.dry + dt / DRY
  if (s.dry >= 1) { s.drops = []; s.dry = 0; s.canvas.remove(); if (s.tex) gl.deleteTexture(s.tex); s.tex = null; live.delete(s); return }
  let full = false
  for (const d of s.drops) { d.age += dt; const x = Math.min(1, d.age / SPREAD); d.r = d.far * (1 - Math.pow(1 - x, 1.7)); full ||= x === 1 }
  const { canvas, tex } = s
  if (gl.canvas.width !== canvas.width || gl.canvas.height !== canvas.height) { gl.canvas.width = canvas.width; gl.canvas.height = canvas.height }
  gl.viewport(0, 0, canvas.width, canvas.height); gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.uniform2f(loc.fit, ...s.fit); gl.uniform2f(loc.size, s.ratio, 1); gl.uniform1f(loc.dry, s.dry)
  const v = new Float32Array(DROPS * 4); s.drops.forEach((d, i) => v.set([d.x, d.y, d.r, d.seed], i * 4)); gl.uniform4fv(loc.drop, v)
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3)
  s.ctx.clearRect(0, 0, canvas.width, canvas.height); s.ctx.drawImage(gl.canvas, 0, 0)
  if (s.on && full && s.dry === 0) live.delete(s)   // 다 번졌으면 그대로 둔다
}

function prepare(s) {
  const { img, canvas } = s, w = img.clientWidth, h = img.clientHeight, k = Math.min(devicePixelRatio, 1.5, 1400 / w)
  canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); s.ratio = w / h
  const r = s.ratio / (img.naturalWidth / img.naturalHeight); s.fit = r > 1 ? [1, 1 / r] : [r, 1]
  if (!s.tex) {
    s.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, s.tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }
  img.after(canvas)
}

// img는 position: relative인 .photo 안에 있어야 한다
export function inkable(img) {
  const canvas = Object.assign(document.createElement('canvas'), { ariaHidden: 'true' })
  const s = { img, canvas, ctx: canvas.getContext('2d'), drops: [], dry: 0, on: false }
  const box = img.parentElement
  const at = (e) => { const r = img.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] }
  const drip = (u, v) => {
    if (!img.complete || !img.naturalWidth || !boot()) return
    s.on = true
    if (!canvas.isConnected) prepare(s)
    const x = u * s.ratio, y = v
    const far = Math.max(...[[0, 0], [s.ratio, 0], [0, 1], [s.ratio, 1]].map(([a, b]) => Math.hypot(a - x, b - y))) + 0.7
    if (s.drops.length === DROPS) s.drops.splice(1, 1)
    s.drops.push({ x, y, far, age: 0, r: 0, seed: Math.random() }); wake(s)
  }
  const leave = () => { if (s.on) { s.on = false; if (canvas.isConnected) wake(s) } }

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let px, py
    box.addEventListener('pointerenter', (e) => { [px, py] = at(e); drip(px, py) })
    // 번지는 동안 붓을 끌면 그 자리에도 물감이 떨어진다
    box.addEventListener('pointermove', (e) => { const [u, v] = at(e); if (!s.on) { [px, py] = [u, v]; drip(u, v) } else if (Math.hypot(u - px, v - py) > 0.16 && s.drops[0]?.age < SPREAD * 0.7) { [px, py] = [u, v]; drip(u, v) } })
    box.addEventListener('pointerleave', leave)
    box.addEventListener('focus', () => box.matches(':focus-visible') && drip(0.5, 0.5)); box.addEventListener('blur', leave)
  } else {
    // 손가락에는 마우스를 올리는 동작이 없으니 사진이 화면에 다 들어오면 번진다. 벗어나면 마른다
    new IntersectionObserver((es) => { const r = es.at(-1).intersectionRatio; if (r > 0.85 && !s.on) img.decode().then(() => drip(0.3 + Math.random() * 0.4, 0.35 + Math.random() * 0.3), () => {}); else if (r < 0.35) leave() }, { threshold: [0.3, 0.9] }).observe(img)
  }
  addEventListener('resize', () => { if (canvas.isConnected) { prepare(s); wake(s) } })
}
