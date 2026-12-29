import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { retry } from './retry.js'
import { noise } from './glsl.js'

// 겉면은 기준 사진과 거기서 얻은 법선 지도, 안쪽 면과 테두리는 셰이더로 만든 두드려 편 청동.
// 모델(tools/mask-build.py)은 폭 1, 몸통 겉면 가운데가 원점. 꼭짓점 색: r 안쪽 면인가, g 법선 지도를 앞뒤로 뒤집는가(뿔의 뒷면), b 뿔 번호 / 2
// 텍스처 좌표는 모델에 없다. 사진을 앞에서 비춘 것이라 위치에서 셈한다
export async function makeMask(base, { narrow = false, anisotropy = 8, envMap = null } = {}) {
  const s = narrow ? '-s' : ''
  const image = (name) => retry(() => new THREE.TextureLoader().loadAsync(`${base}model/${name}${s}.webp`))
  const [gltf, map, normalMap] = await Promise.all([
    retry(() => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}model/mask${s}.glb`)), image('mask-color'), image('mask-normal')])
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = anisotropy
  // 줄인 모델은 좌표를 -1~1 로 눌러 담고 제 크기는 노드에 적어 둔다
  let geometry, meta; const fit = new THREE.Matrix4(); gltf.scene.updateMatrixWorld(); gltf.scene.traverse((o) => { if (o.isMesh) { geometry = o.geometry; fit.copy(o.matrixWorld); meta = o.userData.uv ? o.userData : o.parent.userData } })
  geometry.setAttribute('side', geometry.getAttribute('color')); geometry.deleteAttribute('color')

  const u = { fit: { value: fit }, uvFit: { value: new THREE.Vector4(...meta.uv) }, hornAt: { value: new THREE.Vector4(...meta.horns.flat()) }, gain: { value: 1.5 }, glow: { value: 0.35 }, inner: { value: new THREE.Color('#5c4f43') }, soft: { value: 1 }, look: { value: new THREE.Vector4(0.88, 0.58, 0.2, 0.55) }, shine: { value: new THREE.Vector4(0.32, 0.22, 1, 0.0025) } }
  const material = new THREE.MeshStandardMaterial({ map, normalMap, normalMapType: THREE.ObjectSpaceNormalMap, envMap, envMapIntensity: 0.45, transparent: true, depthWrite: false })
  material.defines = { ...material.defines, OCT: 4 }
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = 'attribute vec3 side; uniform mat4 fit; uniform vec4 uvFit, hornAt; varying vec3 vSide, vObj;\n' + sh.vertexShader.replace('#include <uv_vertex>',
      'vSide=side; vObj=(fit*vec4(position,1.)).xyz; vMapUv=vNormalMapUv=vObj.xy*uvFit.xz+uvFit.yw+(side.z>.75?hornAt.zw:side.z>.25?hornAt.xy:vec2(0.));')
    sh.fragmentShader = /* glsl */ `uniform float gain, soft, glow; uniform vec3 inner; uniform vec4 look, shine; varying vec3 vSide, vObj; ${noise}
      // 표면의 높낮이 h 로 법선을 기울인다
      vec3 dent(vec3 n, vec3 p, float h){ vec3 px=dFdx(p), py=dFdy(p), r1=cross(py,n), r2=cross(n,px); float det=dot(px,r1); return normalize(abs(det)*n-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)); }
      // 밝은 빛만 눌러 담는다 (Khronos PBR Neutral)
      vec3 press(vec3 c){ float x=min(c.r,min(c.g,c.b)), o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<.76) return c; float d=.24, np=1.-d*d/(p+d-.76); c*=np/p; return mix(c,vec3(np),1.-1./(.15*(p-np)+1.)); }
      ` + sh.fragmentShader
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float isInner=step(.5,vSide.x), lum=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)), worn=smoothstep(.01,.2,lum);
        vec2 skin=vObj.xy+vObj.z*vec2(.62,.78); // 가파른 자리에서 무늬가 줄지어 늘어지지 않게 깊이를 섞는다
        float mott=fbm(skin*7.), ham=vn(skin*44.), grit=vn(skin*210.);
        diffuseColor.rgb=mix(diffuseColor.rgb*gain, inner*(.62+.7*mott+.12*(grit-.5)), isInner);`)
      // 겉면: 닳아 빛나는 마루는 매끈한 쇠, 어둡게 죽은 골은 거친 녹. 안쪽 면: 망치로 두드려 편 쇠
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(look.x,look.y,worn), clamp(shine.x+shine.y*mott+.06*(grit-.5),.12,1.), isInner);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(mix(look.z,look.w,worn), shine.z, isInner);')
      .replace('#include <normal_fragment_maps>', /* glsl */ `vec3 shape=texture2D(normalMap,vNormalMapUv).xyz*2.-1.; shape.z*=1.-2.*step(.5,vSide.y);
        normal=mix(normalize(normalMatrix*shape), dent(normal,-vViewPosition,mott*.0015+ham*ham*(3.-2.*ham)*shine.w), isInner);`)
      // 안쪽 면은 보는 사람의 왼쪽 위에서 비친 듯 옅게 밝힌다. 장면의 빛은 겉면을 위해 놓여 있어 안쪽에 닿지 않는다
      .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*glow*isInner*(.12+.88*max(dot(normal,normalize(vec3(-.45,.55,.7))),0.));\n#include <opaque_fragment>')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,press(gl_FragColor.rgb),soft);')
  }
  // 흐려질 때 안쪽 면이 비쳐 보이지 않게, 깊이를 먼저 적고 맨 앞의 겉만 칠한다
  const depth = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ colorWrite: false })); depth.renderOrder = 1
  const mesh = new THREE.Mesh(geometry, material); mesh.renderOrder = 2
  const body = new THREE.Group(); body.applyMatrix4(fit); body.add(depth, mesh)
  const group = new THREE.Group(); group.add(body)
  return { group, material, u }
}
