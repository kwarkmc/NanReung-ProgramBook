import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { makeVoid, makeVeil } from './void.js'
import { makeMask } from './mask.js'
import { makeStudio } from './light.js'
import { makeCloth } from './cloth.js'
import { makeAir, makeButterflies } from './air.js'
import { makeTitle } from './title.js'
import { desktop, mobile } from '../stage.js'
import { palette } from '../palette.js'

const smooth = (x) => x * x * (3 - 2 * x)

export function makeWorld(canvas, { base, narrow, still }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const dpr = Math.min(devicePixelRatio, narrow ? 1.75 : 2)
  renderer.setPixelRatio(dpr)
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.05, 60)
  cam.position.z = 10
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose()

  const back = makeVoid(), veil = makeVeil(), cloth = makeCloth(narrow), air = makeAir(narrow ? 390 : 1050, dpr), fly = makeButterflies(narrow ? 11 : 24)
  scene.add(back.mesh, veil.mesh, cloth.mesh, air.pts, fly.mesh)
  // 빛은 왼쪽 위 하나, 윤곽을 떼어 내는 뒷빛 하나
  const key = new THREE.DirectionalLight(0xffffff), rim = new THREE.DirectionalLight(0xffffff)
  key.position.set(-6, 6, 1.6); rim.position.set(5, 2, -3); scene.add(key, rim)
  const white = new THREE.Color(palette.bright ? palette.ink : '#f6f3ee'), blood = new THREE.Color(palette.blood)

  let mask, title, glow = 0
  const ready = Promise.all([makeMask(base, { narrow, anisotropy: renderer.capabilities.getMaxAnisotropy(), envMap: makeStudio(renderer) }), makeTitle(base)]).then(async ([m, t]) => {
    mask = m; title = t; glow = m.u.glow.value; scene.add(m.group, t.mesh); place()
    await renderer.compileAsync(scene, cam)
  })

  let stage = desktop, keys = [], cur = null
  const ptr = new THREE.Vector2(), look = new THREE.Vector2(), hit = new THREE.Vector3(99, 0, 0)
  let push = 0, gust = 0, drag = 0, lastY = scrollY, boost = 0, intro = still ? 1 : 0

  function place() {
    const w = innerWidth, h = innerHeight
    stage = w / h < 0.85 ? mobile : desktop
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix()
    back.u.aspect.value = w / h
    let acc = {}
    keys = stage.keys.map(([id, f, v]) => {
      const el = document.getElementById(id), top = el.getBoundingClientRect().top + scrollY
      acc = { ...acc, ...v }
      return { at: top + f * Math.max(1, el.offsetHeight - (f > 0 ? h : 0)), v: acc }
    })
    for (let i = 1; i < keys.length; i++) keys[i].at = Math.max(keys[i].at, keys[i - 1].at + 1)
    if (title) { title.mesh.position.set(stage.title.x, stage.title.y, 1.1); title.mesh.scale.setScalar(stage.title.h) }
    // 넓지 않은 가로 화면에서는 장면 전체를 조금 물린다
    cam.position.z = stage === desktop ? 10 * Math.max(1, 1.55 / cam.aspect) : 10
  }
  const sample = (y) => {
    let i = 0
    while (i < keys.length - 2 && y > keys[i + 1].at) i++
    const a = keys[i], b = keys[i + 1], t = smooth(Math.min(1, Math.max(0, (y - a.at) / (b.at - a.at)))), o = {}
    for (const k in b.v) o[k] = a.v[k] + (b.v[k] - a.v[k]) * t
    return o
  }

  addEventListener('pointermove', (e) => {
    ptr.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
    if (e.pointerType === 'mouse') push = Math.min(1, push + Math.hypot(e.movementX, e.movementY) * 0.012)
  }, { passive: true })
  let tx = null
  addEventListener('touchstart', (e) => { tx = e.touches[0].clientX }, { passive: true })
  addEventListener('touchmove', (e) => { drag = THREE.MathUtils.clamp(drag + (e.touches[0].clientX - tx) * 0.006, -0.55, 0.55); tx = e.touches[0].clientX; push = 0.8 }, { passive: true })
  addEventListener('resize', place)
  new ResizeObserver(place).observe(document.body)
  place()

  const timer = new THREE.Timer(); timer.connect(document)
  // snap, peek 은 개발할 때 장면을 한 자리에 세워 놓고 들여다보는 데 쓴다
  const api = { ready, state: () => cur, begin() { began = true }, onFrame: null, place, snap() { cur = null; intro = 1 }, peek: () => ({ cam, mask, scene }) }
  let began = false, t = 0

  renderer.setAnimationLoop(() => {
    timer.update()
    const dt = Math.min(timer.getDelta(), 0.05), y = scrollY
    t += still ? 0 : dt
    const target = sample(y)
    if (!cur || Math.abs(y - lastY) > innerHeight * 2.5) cur = target
    else { const k = 1 - Math.exp(-dt * 7); for (const n in target) cur[n] += (target[n] - cur[n]) * k }
    const vel = THREE.MathUtils.clamp((y - lastY) / innerHeight / Math.max(dt, 0.004), -4, 4); lastY = y
    boost += (vel - boost) * Math.min(1, dt * 5)
    look.lerp(ptr, 1 - Math.exp(-dt * 3.2)); drag *= Math.exp(-dt * 0.7); push *= Math.exp(-dt * 2.2)
    gust = Math.sin(t * 0.37) * 0.5 + 0.5 + Math.abs(boost) * 0.25
    if (began && intro < 1) intro = Math.min(1, intro + dt / 3.4)

    const s = cur, m = still ? 0 : 1
    const day = palette.bright ? 1 : s.light, lerp = THREE.MathUtils.lerp
    const lit = smooth(THREE.MathUtils.clamp((s.lit - 0.3) / 0.7, 0, 1)) // 무대 조명. 표의 lit 이 0.3 에 닿으면 다 꺼진다
    back.u.t.value = t; back.u.light.value = s.light; back.u.haze.value = s.haze; back.u.at.value.set(0.5 + s.x * 0.1 / Math.max(1, cam.aspect * 0.6), 0.5 + s.y * 0.12)
    veil.u.dark.value = Math.max(s.dark, 1 - Math.min(1, intro * 2.6)); veil.mesh.visible = veil.u.dark.value > 0.004
    // 천은 표지가 열릴 때 한 번 펼쳐진다
    const open = 1 - Math.pow(1 - THREE.MathUtils.clamp((intro - 0.12) / 0.8, 0, 1), 3)
    cloth.u.t.value = t; cloth.u.gust.value = gust; cloth.u.reach.value = s.reach * open * 1.12; cloth.u.leave.value = s.leave; cloth.mesh.visible = s.reach > 0.01 && s.leave < 0.99
    cloth.mesh.position.set(s.cx - look.x * 0.16 * m, s.cy - look.y * 0.08 * m, 0); cloth.mesh.scale.setScalar(s.cs)

    const k2 = s.light, vx = 0.3 - 0.4 * k2, vy = -0.2 - 0.42 * k2
    const o = air.u.off.value; o.x += vx * dt * m * (1 + gust * 0.5); o.y += (vy + boost * 0.8) * dt * m; o.z += 0.12 * dt * m
    air.u.t.value = t; air.u.kind.value = s.light; air.u.amt.value = s.amt * Math.min(1, intro * 2)
    hit.set(ptr.x, ptr.y, 0.5).unproject(cam).sub(cam.position); hit.multiplyScalar(-cam.position.z / hit.z).add(cam.position)
    air.u.ptr.value.copy(hit); air.u.push.value = push * m

    fly.u.t.value = t; fly.u.burst.value = s.fly; fly.u.solo.value = s.solo; fly.u.soloPos.value.set(s.bx, s.by, 1.5); fly.u.spread.value = stage === mobile ? 0.17 : Math.min(1, cam.aspect / 1.5)
    fly.u.col.value.copy(white).lerp(blood, Math.min(1, s.fly * 3)); fly.mesh.visible = s.fly > 0.001 || s.solo > 0.01

    if (mask) {
      const g = mask.group, rise = 1 - Math.pow(1 - THREE.MathUtils.clamp(intro * 1.35 - 0.12, 0, 1), 3)
      g.visible = s.show * rise > 0.01
      // 조명이 꺼지면 마우스로 돌려 보는 것도 멈춘다. 뒤쪽이 빛 속에 드러나지 않게
      g.position.set(s.x, s.y + Math.sin(t * 0.7) * 0.07 - (1 - rise) * 1.1, s.z - (1 - rise) * 1.6)
      g.scale.setScalar(s.s)
      g.rotation.set(s.rx - look.y * stage.look * 0.6 * lit * m + Math.sin(t * 0.5) * 0.02, s.ry + (look.x * stage.look * m + drag) * lit, s.rz + Math.sin(t * 0.43) * 0.018)
      mask.material.opacity = Math.min(1, s.show * rise * 1.2); mask.material.envMapIntensity = lerp(0.45, 0.8, day) * lit; mask.u.glow.value = glow * lit
      fly.u.wall.value = stage === mobile ? 0.5 : -2.3 // 왼쪽 글을 가리지 않는 선
      fly.u.origin.value.set(g.position.x + (stage === mobile ? 0.55 : 0), g.position.y + (stage === mobile ? 1.1 : 0.3), 0.6)
    }
    if (title) {
      title.u.write.value = still ? 1 : THREE.MathUtils.clamp((intro - 0.3) / 0.62, 0, 1); title.u.burn.value = s.burn; title.mesh.visible = s.burn < 0.995
      title.mesh.position.x = stage.title.x - look.x * 0.09 * m; title.mesh.position.y = stage.title.y - look.y * 0.05 * m
    }
    key.intensity = lerp(3.4, 1.9, day) * lit; rim.intensity = lerp(2.2, 1, day) * lit; scene.environmentIntensity = lerp(0.2, 0.5, day) * lit
    renderer.render(scene, cam)
    api.onFrame?.(t, dt, s, boost)
  })
  return api
}
