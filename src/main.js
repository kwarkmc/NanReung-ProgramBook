import '@fontsource/song-myung/400.css'
import '@fontsource/gowun-batang/400.css'
import '@fontsource/gowun-batang/700.css'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import T from 'virtual:text' // 문구/ 폴더의 글
import * as C from './layout.js'
import { palette } from './palette.js'
import { inkable } from './ink.js'
import { makeWorld } from './scene/world.js'

gsap.registerPlugin(ScrollTrigger, SplitText)
const base = import.meta.env.BASE_URL
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n }
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const tall = () => innerWidth / innerHeight < 0.85
const photoSrc = (n) => `${base}img/stage/${String(n).padStart(2, '0')}.webp`

/* ---------- 내용 채우기 ---------- */
for (const [kind, text] of T.warnings) $('#warning ul').append(el('li', { className: kind }, el('span', { textContent: text })))
for (const p of T.rows['시놉시스']) $('#synopsis .body').append(el('p', { textContent: p }))
for (const b of T.about) $('.essay').append(
  typeof b === 'string' ? el('p', { textContent: b })
    : b.h ? el('h3', { textContent: b.h })
      : b.big ? el('p', { className: 'big', textContent: b.big })
        : el('figure', {}, el('div', { className: 'photo' }, el('img', { src: photoSrc(b.photo), alt: T.t['사진 설명'], loading: 'lazy', width: 1440, height: 960 })), el('figcaption', { textContent: T.t['사진 설명'] })))
for (const name of T.cast) $('.veiled').append(el('li', {}, el('img', { src: base + 'img/mask.webp', alt: '', loading: 'lazy' }), el('p', { textContent: name })))
T.credits.forEach(([r, n]) => $('#credits dl').append(el('div', {}, el('dt', { textContent: r }), el('dd', {}, ...n.map((x) => el('span', { textContent: x }))))))

/* ---------- 창 ---------- */
const open = (d) => { d.showModal(); document.documentElement.classList.add('held') }
for (const d of $$('dialog')) {
  $('.close', d).onclick = () => d.close()
  d.addEventListener('close', () => document.documentElement.classList.remove('held'))
  d.addEventListener('click', (e) => { if (e.target === d) d.close() })
}
const go = (id) => { const t = document.getElementById(id); scrollTo({ top: t.getBoundingClientRect().top + scrollY, behavior: 'instant' }); const h = $('h2', t); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }) } }
for (const [id, name] of [['hero', T.t['목차 첫 줄']], ...C.sections.map(([id, k]) => [id, T.t['제목: ' + k]])]) $('#toc ol').append(el('li', {}, el('a', { href: '#' + id, textContent: name, onclick: (e) => { e.preventDefault(); $('#toc').close(); go(id) } })))
$('#menu').onclick = () => {
  const here = $$('main > section').findLast((s) => s.getBoundingClientRect().top < innerHeight / 2)?.id
  $$('#toc a').forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + here))
  open($('#toc'))
}
$('.again').onclick = () => go('hero')
$('.skip').onclick = (e) => { e.preventDefault(); go('synopsis') }

/* ---------- 넘버 ---------- */
const songs = T.acts.flatMap((a) => a.songs)
for (const act of T.acts) {
  const ol = el('ol')
  $('.acts').append(el('div', { className: 'act' }, el('h3', { textContent: act.name }), ol))
  for (const s of act.songs) {
    const { no, name } = s
    const b = el('button', { type: 'button', onclick: () => sing(songs.indexOf(s)) }, el('span', { className: 'no', textContent: no.replace('M', '') }), el('span', { className: 'name', textContent: name }))
    b.setAttribute('aria-label', `${no} ${name}, 가사 보기`)
    ol.append(el('li', {}, b))
  }
}
let at = 0
function sing(i) {
  at = i
  const { no, name, verse } = songs[i], d = $('#lyric'), v = $('.verse', d)
  $('h2', d).replaceChildren(el('span', { className: 'no', textContent: no }), el('span', { className: 'song', textContent: name }))
  v.replaceChildren(...verse.map((s) => el('div', { className: 'stanza' }, ...(s.who ? [el('h3', { textContent: s.who })] : []), el('p', {}, ...s.lines.map((l) => el('span', { textContent: l }))))))
  v.scrollTop = 0
  const [p, n] = [$('.prev', d), $('.next', d)]
  p.hidden = i === 0; n.hidden = i === songs.length - 1
  p.textContent = songs[i - 1]?.name ?? ''; n.textContent = songs[i + 1]?.name ?? ''
  if (!d.open) open(d)
  $('h2', d).focus()
}
$('#lyric .prev').onclick = () => sing(at - 1)
$('#lyric .next').onclick = () => sing(at + 1)

/* ---------- 무대 사진 ---------- */
let shot = 0
const show = (i) => { shot = (i + C.stagePhotos.length) % C.stagePhotos.length; $('#photo img').src = photoSrc(C.stagePhotos[shot]); $('#photo img').alt = `무대 사진 ${shot + 1}`; if (!$('#photo').open) open($('#photo')) }
C.stagePhotos.forEach((n, i) => $('.strip').append(el('li', {}, el('button', { type: 'button', className: 'photo', ariaLabel: `무대 사진 ${i + 1} 크게 보기`, onclick: () => show(i) }, el('img', { src: photoSrc(n), alt: '', loading: 'lazy' })))))
if (!still) $$('.photo img').forEach(inkable)
$('#photo .prev').onclick = () => show(shot - 1)
$('#photo .next').onclick = () => show(shot + 1)
addEventListener('keydown', (e) => {
  const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s) return
  if ($('#photo').open) show(shot + s)
  else if ($('#lyric').open && songs[at + s]) sing(at + s)
})

/* ---------- 인물: 빛의 실 ---------- */
const svg = $('#people svg'), web = $('.web'), told = $('.told'), NS = 'http://www.w3.org/2000/svg'
const nodes = Object.fromEntries(Object.entries(C.people).map(([id, at]) => {
  const p = { id, ...at, ...T.people[id] }
  const b = el('button', { type: 'button', className: p.big ? 'big' : '' }, ...p.name.split(' ').flatMap((w, i) => [i ? ' ' : '', el('span', { textContent: w })]))
  const pick = () => choose(p.id)
  b.addEventListener('click', pick); b.addEventListener('focus', pick); b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pick())
  $('#people ul').append(el('li', {}, b)); return [p.id, { ...p, b }]
}))
const lines = T.threads.map(([a, b, label], i) => {
  const path = document.createElementNS(NS, 'path'), text = document.createElementNS(NS, 'text'); text.textContent = label
  svg.append(path, text); return { a, b, path, text, pluck: 0, f: 17 + i * 1.7, sag: 26 + (i * 37) % 40 }
})
let chosen
function choose(id) {
  if (chosen === id) return
  chosen = id
  for (const n of Object.values(nodes)) { n.b.classList.toggle('on', n.id === id); n.b.classList.toggle('near', lines.some((l) => (l.a === id && l.b === n.id) || (l.b === id && l.a === n.id))) }
  for (const l of lines) { const on = l.a === id || l.b === id; l.path.classList.toggle('on', on); l.text.classList.toggle('on', on); if (on) l.pluck = 1 }
  told.replaceChildren(el('strong', { textContent: nodes[id].name }), nodes[id].text)
  if (!still) gsap.fromTo(told, { opacity: 0 }, { opacity: 1, duration: 0.45 })
}
function layPeople() {
  const w = web.clientWidth, h = web.clientHeight, k = tall() ? 'm' : 'd'
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
  for (const n of Object.values(nodes)) { n.x = n[k][0] / 100 * w; n.y = n[k][1] / 100 * h; n.b.style.left = n.x + 'px'; n.b.style.top = n.y + 'px' }
  drawThreads(0, 0)
}
function drawThreads(t, dt) {
  for (const l of lines) {
    const A = nodes[l.a], B = nodes[l.b]; l.pluck *= Math.exp(-dt * 2.4)
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, wob = Math.sin(t * l.f) * l.pluck * 16 + Math.sin(t * 0.8 + l.f) * 4
    const sag = l.sag * (1 - l.pluck * 0.6), cx = (A.x + B.x) / 2 - (dy / len) * wob, cy = (A.y + B.y) / 2 + (dx / len) * wob + sag
    l.path.setAttribute('d', `M${A.x} ${A.y}Q${cx} ${cy} ${B.x} ${B.y}`)
    l.text.setAttribute('x', (A.x + B.x) / 4 + cx / 2); l.text.setAttribute('y', (A.y + B.y) / 4 + cy / 2 - 9)
  }
}
layPeople(); choose('난릉왕'); addEventListener('resize', layPeople); new ResizeObserver(layPeople).observe(web)

/* ---------- 글의 움직임 ---------- */
function motion() {
  const mm = gsap.matchMedia()
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // 첫 문장: 가면 안의 어둠에서 한 글자씩 숨처럼 떠오른다
    const q = SplitText.create('#gate blockquote span', { type: 'chars' })
    gsap.timeline({ scrollTrigger: { trigger: '#gate', start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
      .fromTo(q.chars, { opacity: 0, filter: 'blur(14px)', y: 18 }, { opacity: 1, filter: 'blur(0px)', y: 0, stagger: 0.05, duration: 0.4, ease: 'power2.out' }, 4.7)
      .to('#gate blockquote', { opacity: 0, duration: 0.8 }, 9).to({}, { duration: 0.2 }, 9.8)

    // 트리거 워닝: 뜻대로 움직이는 글
    for (const li of $$('#warning li')) {
      const s = $('span', li), kind = li.className
      const tl = gsap.timeline({ paused: true })
      if (kind === 'slash') {
        const top = s.cloneNode(true), low = s.cloneNode(true); top.ariaHidden = low.ariaHidden = 'true'; top.className = 'cut a'; low.className = 'cut b'; li.append(top, low)
        tl.set(s, { opacity: 0 }).fromTo(top, { x: 0, y: 0 }, { x: 14, y: -5, duration: 0.18, ease: 'power4.out' }, 0.15).fromTo(low, { x: 0, y: 0 }, { x: -12, y: 6, duration: 0.18, ease: 'power4.out' }, 0.15)
          .fromTo(li, { '--cut': 0 }, { '--cut': 1, duration: 0.22, ease: 'power4.in' }, 0).to(li, { '--cut': 2, duration: 0.5 }, 0.3).to([top, low], { x: 0, y: 0, duration: 1.4, ease: 'power3.inOut' }, 1.1)
      }
      if (kind === 'bleed') tl.fromTo(li, { '--blood-at': '0%' }, { '--blood-at': '210%', duration: 4, ease: 'power1.inOut' })
      if (kind === 'quake') { const c = SplitText.create(s, { type: 'chars' }).chars; tl.to(c, { duration: 1.5, ease: 'none', keyframes: { y: [0, -9, 7, -6, 5, -3, 2, 0], rotation: [0, 3, -3, 2, -2, 1, 0, 0] }, stagger: { each: 0.018, from: 'center' } }) }
      if (kind === 'flare') tl.fromTo(li, { '--glow': 0 }, { '--glow': 1, duration: 1.1, ease: 'sine.inOut' }).to(li, { '--glow': 0, duration: 2.2, ease: 'sine.inOut' })
      if (kind === 'shout') { const c = SplitText.create(s, { type: 'chars' }).chars; tl.fromTo(c, { scale: 1 }, { scale: (i) => 1 + i * 0.075, x: (i) => i * i * 0.85, duration: 0.28, ease: 'back.out(2)', stagger: 0.012 }).to(c, { scale: 1, x: 0, duration: 1.1, ease: 'power2.inOut' }, 1.2) }
      ScrollTrigger.create({ trigger: li, start: 'top 68%', onEnter: () => tl.restart(), onEnterBack: () => tl.restart() })
      li.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && !tl.isActive() && tl.restart())
    }
    // 시놉시스: 읽는 속도로 밝아진다
    for (const p of $$('#synopsis .body p')) SplitText.create(p, { type: 'words', autoSplit: true, onSplit: (x) => gsap.fromTo(x.words, { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: p, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } }) })
    // 맺음
    gsap.timeline({ scrollTrigger: { trigger: '#end', start: 'top top', end: 'bottom bottom', scrub: 0.5 } }).fromTo('.bye', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.2, ease: 'none' }, 0.72).to({}, { duration: 0.08 }, 0.92)
  })
  // 데스크톱: 사진 띠가 스크롤을 따라 옆으로 흐른다
  mm.add('(min-aspect-ratio: 85/100) and (prefers-reduced-motion: no-preference)', () => {
    const strip = $('.strip'), far = () => Math.max(0, strip.scrollWidth - innerWidth)
    const setH = () => { $('#stage').style.height = far() + innerHeight + 'px' }
    setH(); ScrollTrigger.addEventListener('refreshInit', setH)
    gsap.to(strip, { x: () => -far(), ease: 'none', scrollTrigger: { trigger: '#stage', start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } })
    return () => { ScrollTrigger.removeEventListener('refreshInit', setH); $('#stage').style.height = '' }
  })
}

/* ---------- 시작 ---------- */
const root = document.documentElement
if (still) root.classList.add('still')
let world, bright = false
try {
  world = makeWorld($('#scene'), { base, narrow: tall(), still })
  let peopleOn = false
  const io = new IntersectionObserver((es) => (peopleOn = es.at(-1).isIntersecting))
  io.observe($('#people'))
  world.onFrame = (t, dt, s, boost) => {
    root.classList.toggle('dawn', s.light > 0.5) !== bright && (bright = !bright, $('meta[name=theme-color]').content = bright ? palette.day : palette.night)
    if (still) return
    if (peopleOn) drawThreads(t, dt)
  }
  if (import.meta.env.DEV) window.world = world
} catch (e) { console.error(e); root.classList.add('flat') }

document.fonts.ready.then(() => { motion(); ScrollTrigger.refresh(); world?.place() })
;(world?.ready ?? Promise.resolve()).catch((e) => { console.error(e); root.classList.add('flat') }).then(() => { world?.begin(); root.classList.add('begun') })
