import * as THREE from 'three'
import { retry } from './retry.js'
import { palette } from '../palette.js'
import { noise, tail } from './glsl.js'

// 포스터의 붓글씨. 획 순서대로 써지고, 떠날 때는 재처럼 흩어진다.
export async function makeTitle(base) {
  const tex = await retry(() => new THREE.TextureLoader().loadAsync(base + 'img/title.webp'))
  const u = { map: { value: tex }, write: { value: 0 }, burn: { value: 0 }, t: { value: 0 }, ink: { value: new THREE.Color(palette.bone) } }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1144 / 2139, 1), new THREE.ShaderMaterial({
    uniforms: u, defines: { OCT: 4 }, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform float write, burn, t; uniform vec3 ink; varying vec2 vUv; ${noise}
      void main(){ vec2 s=texture2D(map,vUv).rg; float n=fbm(vUv*vec2(9.,17.));
        float a=s.r*smoothstep(-.012,.02,write*1.06-s.g-(n-.5)*.03);
        float b=burn*1.25-.12, k=n+(1.-vUv.y)*.22; float gone=smoothstep(b,b+.03,k);
        gl_FragColor=vec4(ink,a*gone); if(gl_FragColor.a<.004) discard; ${tail} }`,
  }))
  m.renderOrder = 3
  return { mesh: m, u }
}
