import * as THREE from 'three'
import { noise, tail } from './glsl.js'
import { palette } from '../palette.js'

const c = (h) => new THREE.Color(h)
const full = (material, order) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); m.frustumCulled = false; m.renderOrder = order; return m }
const vert = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,.9999,1.); }'

// 빈 무대와 안개 한 겹. light 0 어둠, 1 눈밭
export function makeVoid() {
  const u = { t: { value: 0 }, aspect: { value: 1 }, light: { value: 0 }, haze: { value: 1 }, at: { value: new THREE.Vector2(0.66, 0.45) }, a0: { value: c(palette.night) }, b0: { value: c(palette.nightHaze) }, a1: { value: c(palette.day) }, b1: { value: c(palette.dayHaze) } }
  return { u, mesh: full(new THREE.ShaderMaterial({
    uniforms: u, defines: { OCT: 4 }, depthTest: false, depthWrite: false, vertexShader: vert,
    fragmentShader: /* glsl */ `varying vec2 vUv; uniform float t, aspect, light, haze; uniform vec2 at; uniform vec3 a0,b0,a1,b1; ${noise}
      void main(){ vec2 k=vec2(aspect,1.), q=vUv*k; float d=length((vUv-at)*vec2(min(aspect,1.4),1.25));
        float m=fbm(q*vec2(1.3,2.4)+fbm(q*1.8+vec2(t*.03,0.))*1.3-vec2(t*.02,0.));
        float g=smoothstep(.85,0.,d)*(.4+.85*m)*haze;
        float L=clamp(light*2.6-(vUv.y+(m-.5)*.6)*1.1,0.,1.)*smoothstep(0.,.15,light); L=L*L*(3.-2.*L);
        vec3 col=mix(mix(a0,b0,clamp(g,0.,1.)),mix(a1,b1,clamp(m*.8+(1.-vUv.y)*.5,0.,1.)),L);
        col+=(h21(gl_FragCoord.xy+fract(t))-.5)*.0025;
        gl_FragColor=vec4(col,1.); ${tail} }`,
  }), -10) }
}

// 화면을 덮는 어둠
export function makeVeil() {
  const u = { dark: { value: 0 }, tint: { value: c(palette.night) } }
  return { u, mesh: full(new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: vert,
    fragmentShader: /* glsl */ `uniform float dark; uniform vec3 tint; void main(){ gl_FragColor=vec4(tint,clamp(dark,0.,1.)); ${tail} }`,
  }), 5) }
}
