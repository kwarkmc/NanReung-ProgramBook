import * as THREE from 'three'

// 가면에만 비치는 방. 어두운 방에 빛나는 판 몇 장을 세워 청동에 또렷한 반사가 맺히게 한다. 포스터처럼 오른쪽 위는 따뜻하고 왼쪽은 서늘하다
export const WARM = '#ffdcb8', COOL = '#a9c0cf'
export function makeStudio(renderer) {
  const room = new THREE.Scene(); room.background = new THREE.Color(0x030303)
  const panel = (w, h, at, power, tint = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(...at); m.lookAt(0, 0, 0); room.add(m)
  }
  panel(7, 5, [6, 7, 4], 8, WARM)      // 오른쪽 위의 큰 빛
  panel(1.2, 9, [-8, 1, -4], 9, COOL)   // 왼쪽 뒤의 가는 빛
  panel(9, 1.2, [0, 9, -3], 6, WARM) // 머리 위 띠
  panel(10, 3, [2, -7, 5], 0.9, WARM) // 바닥에서 올라오는 옅은 빛
  panel(4, 6, [-9, 1, 6], 3.4, COOL) // 왼쪽 앞의 옅은 빛
  const pm = new THREE.PMREMGenerator(renderer), map = pm.fromScene(room, 0.035).texture
  pm.dispose(); room.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })
  return map
}
