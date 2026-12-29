import * as THREE from 'three'
import { noise, tail } from './glsl.js'
import { palette } from '../palette.js'

const c = (h) => new THREE.Color(h)
const full = (material, order) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); m.frustumCulled = false; m.renderOrder = order; return m }
const vert = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,.9999,1.); }'

// 포스터의 무대. 왼쪽은 남빛 어둠, 오른쪽 위에서 빛줄기가 든다. beam 빛줄기의 세기, light 맺음에서 떠오르는 흙바닥
export function makeVoid(ground) {
  const u = { t: { value: 0 }, aspect: { value: 1 }, light: { value: 0 }, beam: { value: 1 }, haze: { value: 1 }, shade: { value: new THREE.Vector4(0.7, 0.2, 0.3, 0) }, map: { value: ground }, a0: { value: c(palette.night) }, b0: { value: c(palette.earth) }, amber: { value: c(palette.amber) } }
  return { u, mesh: full(new THREE.ShaderMaterial({
    uniforms: u, defines: { OCT: 4 }, depthTest: false, depthWrite: false, vertexShader: vert,
    fragmentShader: /* glsl */ `varying vec2 vUv; uniform float t, aspect, light, beam, haze; uniform vec4 shade; uniform sampler2D map; uniform vec3 a0,b0,amber; ${noise}
      void main(){ vec2 q=vUv*vec2(aspect,1.);
        float m=fbm(q*vec2(1.3,2.4)+fbm(q*1.8+vec2(t*.03,0.))*1.3-vec2(t*.02,0.));
        // 빛은 화면 밖 오른쪽 위에서 부챗살로 퍼진다
        float wide=clamp(aspect,.62,1.5); vec2 v=vec2(aspect*1.0+.03,1.1)-q; float len=length(v), an=atan(v.x/wide,v.y);
        float cone=smoothstep(-2.2,-.6,an)*smoothstep(.98,.42,an);
        float rays=.42+.95*smoothstep(.25,.8,vn(vec2(an*8.5+t*.035,3.)))+.4*(vn(vec2(an*24.-t*.05,9.))-.5);
        float ray=cone*rays*exp(-len*1.75)*smoothstep(1.75,.35,len)*(.72+.56*m)*beam;
        float warm=exp(-pow(length((vUv-vec2(.92,.42))*vec2(1.25,1.1)),2.)*2.6)*(.45+.8*m)*haze;
        vec3 col=mix(a0,b0,clamp(warm*.75,0.,1.)); col+=amber*ray*.8;
        // 흙바닥은 아래에서 떠오른다. 빛은 오른쪽에 고인다
        float top=mix(-.02,aspect<.85?.37:.43,smoothstep(0.,1.,light)), gy=vUv.y/max(top,.001); 
        if(light>.001 && gy<1.){ float hgt=max(top,.05), scale=max(aspect/1.85,hgt*1.05); vec2 g=vec2(1.-(aspect-q.x)/(scale*1.85), 1.-(top-vUv.y)/hgt*max(.74,min(1.,hgt/scale)));
          vec3 e=texture2D(map,g).rgb; e*=(1.3+2.4*smoothstep(.15,1.,vUv.x))*light;
          float k=smoothstep(1.,.72,gy)*light;
          vec2 sh=(vUv-shade.xy)*vec2(1.,2.6)/shade.z; e*=1.-.82*shade.w*exp(-dot(sh,sh)*1.4);
          col=mix(col,e+amber*ray*.35,k); }
        col+=(h21(gl_FragCoord.xy+fract(t))-.5)*.004;
        gl_FragColor=vec4(max(col,0.),1.); ${tail} }`,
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
