import * as THREE from 'three'
import { tail } from './glsl.js'
import { palette } from '../palette.js'

// 재가 빛 속의 먼지로 바뀐다. kind: 0 재, 1 먼지
const BOX = new THREE.Vector3(17, 10, 11)
export function makeAir(count, dpr) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(count * 3), r = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); r.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4) }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 4))
  const u = { t: { value: 0 }, off: { value: new THREE.Vector3() }, kind: { value: 0 }, col: { value: new THREE.Color(palette.mist) }, amt: { value: 1 }, px: { value: dpr }, box: { value: BOX }, ptr: { value: new THREE.Vector3(99, 0, 0) }, push: { value: 0 }, dust: { value: new THREE.Color(palette.amber).multiplyScalar(1.7) } }
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
    vertexShader: /* glsl */ `
      attribute vec4 r; uniform float t, kind, amt, px, push; uniform vec3 off, box, ptr; varying vec4 vR; varying float vA, vSoft;
      void main(){ vR=r; float sp=.45+r.x*1.1;
        vec3 p=mod(position*box+off*sp, box)-box*.5; p.z-=1.2;
        float w=mix(1.,.5,kind);
        p.x+=sin(t*(.5+r.y)+r.z*40.)*.28*w+sin(t*1.7+r.x*30.)*.06; p.y+=cos(t*(.4+r.z)+r.y*30.)*.16;
        vec2 dv=p.xy-ptr.xy; float dd=dot(dv,dv); p.xy+=normalize(dv+1e-4)*push*.9*exp(-dd*.9)*smoothstep(-4.,2.,p.z);
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        float near=1./-mv.z; float big=pow(r.w,5.);
        float s=mix(.03+.09*big,.018+.05*big,kind);
        gl_PointSize=clamp(s*near*1700.*px,1.2,90.*px); vSoft=smoothstep(4.5,1.5,-mv.z);
        vA=step(r.y,amt)*smoothstep(0.,.10,position.y>-1.?1.:0.)*smoothstep(-box.y*.5,-box.y*.5+1.4,p.y)*smoothstep(box.y*.5,box.y*.5-1.4,p.y)*smoothstep(1.2,2.6,-mv.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform float t, kind; uniform vec3 col, dust; varying vec4 vR; varying float vA, vSoft;
      void main(){ vec2 q=gl_PointCoord-.5; float an=vR.z*6.28+t*(vR.x-.5)*1.4; q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;
        float d=length(q)*2.; 
        float a3=atan(q.y,q.x); vec2 fq=q*vec2(1.,1.15+1.6*abs(sin(t*(.6+vR.y)+vR.w*20.))); float fd=length(fq)*2.; float flake=smoothstep(.02,-.14,fd-(.55+.16*sin(a3*2.+vR.x*20.)+.09*sin(a3*5.+vR.y*30.)+.05*sin(a3*11.+vR.z*30.)));
        float snow=smoothstep(1.,mix(.35,.0,vSoft),d);
        float a=mix(flake*mix(.55,.2,vSoft),snow*mix(.9,.3,vSoft),kind); gl_FragColor=vec4(mix(col*(.35+.65*vR.x),dust*(.6+.4*sin(t*(.6+vR.y)+vR.z*30.)),kind)*a,a)*vA; if(vA<.004) discard;
        ${tail} }`,
  })
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 4
  return { pts, u }
}

function wing() {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const x = c.getContext('2d')
  x.fillStyle = '#fff'
  x.beginPath(); x.moveTo(4, 128); x.bezierCurveTo(40, 40, 130, -6, 238, 14); x.bezierCurveTo(250, 60, 200, 112, 150, 132); x.bezierCurveTo(100, 140, 40, 138, 4, 128); x.fill()
  x.beginPath(); x.moveTo(4, 128); x.bezierCurveTo(60, 130, 150, 128, 186, 156); x.bezierCurveTo(200, 200, 150, 236, 132, 250); x.bezierCurveTo(118, 226, 60, 200, 4, 128); x.fill()
  x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'
  for (const [a, b, w] of [[212, 30, 3], [190, 70, 3], [160, 104, 3], [160, 170, 3], [130, 210, 3]]) { x.lineWidth = w; x.beginPath(); x.moveTo(24, 126); x.quadraticCurveTo(a * 0.55, (b + 126) / 2 - 8, a, b); x.stroke() }
  for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(120 + Math.random() * 120, 10 + Math.random() * 230, Math.random() * 5, 0, 7); x.fill() }
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4
  return tex
}

export function makeButterflies(count) {
  const right = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), pos = [], uv = [], idx = []
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) { pos.push(right.attributes.position.getX(i) * s, right.attributes.position.getY(i), 0); uv.push(right.attributes.uv.getX(i), right.attributes.uv.getY(i)) }
  for (const o of [0, 4]) idx.push(o, o + 2, o + 1, o + 2, o + 3, o + 1)
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = count
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  const r = new Float32Array(count * 4); for (let i = 0; i < r.length; i++) r[i] = Math.random()
  r.set([0.5, 0.5, 0.5, 0], 0)
  g.setAttribute('r', new THREE.InstancedBufferAttribute(r, 4)); g.setAttribute('id', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1))
  const u = { t: { value: 0 }, burst: { value: 0 }, solo: { value: 0 }, soloPos: { value: new THREE.Vector3() }, origin: { value: new THREE.Vector3(0, -1.8, 0) }, spread: { value: 1 }, wall: { value: -9 }, map: { value: wing() }, col: { value: new THREE.Color('#ffffff') } }
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 r; attribute float id; uniform float t, burst, solo, spread, wall; uniform vec3 soloPos, origin; varying vec2 vUv; varying float vA, vS;
      void main(){ vUv=uv; float f=t*(5.+r.x*5.)+r.y*40.; float flap=(.35+.95*(.5+.5*sin(f)))*(.7+.3*sin(t*.8+r.z*9.));
        vec3 p=position; float x=abs(p.x), s=sign(p.x); p=vec3(s*x*cos(flap),p.y*1.05,x*sin(flap)); vS=.65+.35*cos(flap);
        float size; vec3 c;
        if(id<.5){ size=.30; c=soloPos+vec3(sin(t*.9)*.35+sin(t*2.3)*.08,cos(t*1.3)*.22+sin(f)*.03,sin(t*.7)*.4); vA=solo; }
        else { float d=clamp(burst*1.7-r.w*.7,0.,1.); float e=1.-pow(1.-d,2.2); float a=(r.x-.5)*2.9; 
          c=origin+vec3(sin(a)*(1.2+r.y*4.6)*spread,(.6+cos(a)*(1.5+r.z*3.8)),(r.y-.35)*4.5)*e;
          c+=vec3(sin(t*.8+r.x*20.),cos(t*1.1+r.y*20.)*.6,0.)*.28*e+vec3(0.,sin(f)*.04,0.); c.x=wall+abs(c.x-wall); size=(.10+.17*r.z)*smoothstep(0.,.25,d); vA=smoothstep(0.,.12,d); }
        float yaw=sin(t*.6+r.x*30.)*.9+(r.y-.5)*1.6, tilt=-.9+.4*r.z; 
        p.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.yz; p.xy=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(c+p*size,1.); }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform vec3 col; varying vec2 vUv; varying float vA, vS;
      void main(){ float a=texture2D(map,vUv).a*vA; if(a<.02) discard; gl_FragColor=vec4(col*vS,a*.94); ${tail} }`,
  })
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6
  return { mesh, u }
}
