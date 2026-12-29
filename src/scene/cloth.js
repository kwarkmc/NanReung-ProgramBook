import * as THREE from 'three'
import { noise } from './glsl.js'
import { palette } from '../palette.js'

// 이 화면의 유일한 붉은색. 오른쪽 위에서 들어와 가면 뒤를 지나는 찢긴 깃발 한 폭
export function makeCloth(narrow) {
  const u = { t: { value: 0 }, gust: { value: 0 }, reach: { value: 0 }, leave: { value: 0 } }
  const m = new THREE.MeshLambertMaterial({ color: palette.blood, side: THREE.DoubleSide })
  m.defines = { OCT: 3 }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = /* glsl */ `uniform float t, gust, leave; varying vec2 vCloth;
      vec3 cloth(float x, float v){ float s=t*(.9+gust*.5), k=.25+x;
        float f=sin(x*15.-s*1.9+v*2.4)*.28+sin(x*31.-s*3.1-v*4.)*.08+sin(x*8.-s*1.2+v*5.)*.22;
        float w=1.15+.5*sin(x*5.+1.);
        float y=2.35-3.*x+sin(x*4.4+.4-s*.35)*(.75+.25*x);
        return vec3(6.6-11.8*x+leave*x*2., y+v*w+f*.3*k+leave*leave*7.*(.4+x), -1.9+f*(.5+x*.7)); }
      ` + s.vertexShader
      .replace('#include <beginnormal_vertex>', `float cu=uv.x*1.5-.5, cv=uv.y-.5; vCloth=vec2(cu,uv.y); vec3 cp=cloth(cu,cv); // 0보다 작은 쪽은 넓은 화면을 위한 여분
        vec3 objectNormal=normalize(cross(cloth(cu+.002,cv)-cp, cloth(cu,cv+.01)-cp));`)
      .replace('#include <begin_vertex>', 'vec3 transformed=cp;')
    s.fragmentShader = `uniform float reach; varying vec2 vCloth; ${noise}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float strand=fbm(vec2(vCloth.x*5.,vCloth.y*16.)), fine=vn(vec2(vCloth.x*30.,vCloth.y*90.));
      if(vCloth.x > reach-(strand*.26+fine*.03)*reach) discard;
      float hem=min(vCloth.y,1.-vCloth.y); if(hem < (vn(vec2(vCloth.x*24.,3.))*.05+fine*.015)*smoothstep(.1,.6,vCloth.x)) discard;`)
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, narrow ? 240 : 420, narrow ? 24 : 36), m)
  mesh.frustumCulled = false
  return { mesh, u }
}
