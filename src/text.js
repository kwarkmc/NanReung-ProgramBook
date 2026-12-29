// 문구/ 폴더의 글을 읽어 화면에 넣는다. 빌드할 때와 개발 서버에서만 돈다 (vite.config.js).
// 칸을 빠뜨리거나 잘못 적으면 여기서 멈춘다. 배포도 멈추므로 공개된 페이지는 이전 그대로 남는다.
import fs from 'node:fs'
import path from 'node:path'

const FILES = ['화면.txt', '작품.txt', '사람들.txt', '가사.txt']
const EFFECTS = { 베임: 'slash', 피: 'bleed', 떨림: 'quake', 빛: 'flare', 외침: 'shout' }
const PEOPLE = ['난릉왕', '고위', '소년', '어머니', '샤먼', '난희', '광대']
const KEYS = {
  '화면.txt': ['브라우저 탭 제목', '검색과 공유에 뜨는 설명', '표지 위쪽', '공연 일정과 장소', '표지 아래쪽', '첫 문장', '제목: 트리거 워닝', '제목: 시놉시스', '제목: 작품 소개', '제목: 인물', '제목: 배우', '제목: 넘버', '제목: 무대', '제목: 제작진', '무대 사진 안내', '사진 설명', '주최 이름표', '후원 이름표', '목차 단추', '목차 첫 줄', '닫기 단추', '이전 단추', '다음 단추', '맨 끝 단추'],
  '작품.txt': ['트리거 워닝 여는 말', '트리거 워닝', '트리거 워닝 닫는 말', '시놉시스', '작품 소개 제목', '작품 소개', '작품 소개 글쓴이', ...PEOPLE.map((p) => '인물: ' + p), '인물 관계'],
  '사람들.txt': ['배우', '제작진'],
}

export function readText(root) {
  const stop = (file, no, why) => { throw new Error(`문구/${file}${no ? ` ${no}번째 줄` : ''}: ${why}`) }
  const t = {}, at = {}, acts = []
  for (const file of FILES) {
    const raw = fs.readFileSync(path.join(root, '문구', file), 'utf8').replace(/^\uFEFF/, '')
    if (raw.includes('\uFFFD')) stop(file, 0, '글자가 깨져 있습니다. 저장할 때 인코딩을 UTF-8로 고르세요.')
    const lyric = file === '가사.txt', seen = new Set()
    let box, song, stanza
    raw.split(/\r\n|\r|\n/).forEach((full, i) => {
      const s = full.trim(), no = i + 1
      if (s.startsWith('#')) return
      const head = s.startsWith('[') && (/^\[(.+)\]$/.exec(s)?.[1].trim() ?? stop(file, no, `"${s}" 은(는) [ ] 로 감싼 이름이어야 합니다.`))
      if (head) {
        if (seen.has(head)) stop(file, no, `[${head}] 이(가) 두 번 나옵니다.`)
        seen.add(head)
        if (!lyric) { if (!KEYS[file].includes(head)) stop(file, no, `[${head}] 은(는) 없는 칸입니다. 칸 이름은 바꾸지 마세요.`); box = t[head] = []; at[head] = [] }
        else if (/^M\d/.test(head)) {
          const m = /^(M\d+(?:-\d+)?)\s+(.+)$/.exec(head) ?? stop(file, no, `곡은 [M1 제목] 처럼 적습니다.`)
          if (!acts.length) stop(file, no, '곡보다 먼저 [1막] 처럼 막 이름이 있어야 합니다.')
          acts.at(-1).songs.push(song = { no: m[1], name: m[2], verse: [] }); stanza = null
        } else { acts.push({ name: head, songs: [] }); song = null }
        return
      }
      if (!s) { stanza = null; return }
      if (!lyric) { if (!box) stop(file, no, '[칸 이름]보다 먼저 나온 글입니다.'); box.push(s); at[Object.keys(t).at(-1)].push(no); return }
      if (!song) stop(file, no, '[M1 제목]보다 먼저 나온 가사입니다.')
      const who = /^(.+)[:：]$/.exec(s)?.[1].trim()
      if (who || !stanza) song.verse.push(stanza = { who: who ?? null, lines: [] })
      if (!who) stanza.lines.push(s)
    })
    for (const k of KEYS[file] ?? []) if (!t[k]) stop(file, 0, `[${k}] 칸이 없습니다. 비워 두더라도 칸 이름은 남겨 두세요.`)
  }
  // "앞: 뒤" 로 적는 줄
  const pairs = (file, key) => t[key].map((s, i) => { const m = /^(.+?)\s*[:：]\s*(.*)$/.exec(s) ?? stop(file, at[key][i], `"${s}" 은(는) "이름: 내용" 처럼 적습니다.`); return [m[1], m[2], at[key][i]] })
  const tagged = (s, tags) => { const m = /^(\S+?)\s*[:：]\s*(.+)$/.exec(s); return m && tags.includes(m[1]) ? [m[1], m[2]] : [null, s] }
  return {
    t: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.join(' ')])), rows: t, acts,
    warnings: t['트리거 워닝'].map((s) => { const [k, v] = tagged(s, Object.keys(EFFECTS)); return [EFFECTS[k] ?? '', v] }),
    about: t['작품 소개'].map((s, i) => {
      const [k, v] = tagged(s, ['소제목', '사진', '강조'])
      if (k === '사진' && !fs.existsSync(path.join(root, 'public/img/stage', v.padStart(2, '0') + '.webp'))) stop('작품.txt', at['작품 소개'][i], `${v}번 사진이 없습니다.`)
      return k === '소제목' ? { h: v } : k === '강조' ? { big: v } : k === '사진' ? { photo: +v } : v
    }),
    people: Object.fromEntries(PEOPLE.map((p) => { const [name, ...rest] = t['인물: ' + p]; return [p, { name: name ?? stop('작품.txt', 0, `[인물: ${p}] 첫 줄에 화면에 나올 이름이 있어야 합니다.`), text: rest.join(' ') }] })),
    threads: pairs('작품.txt', '인물 관계').map(([who, label, no]) => {
      const [a, b] = who.split(/\s*-\s*/)
      if (!PEOPLE.includes(a) || !PEOPLE.includes(b)) stop('작품.txt', no, `"${who}" 의 이름은 ${PEOPLE.join(', ')} 가운데 둘이어야 합니다.`)
      return [a, b, label]
    }),
    cast: t['배우'],
    credits: pairs('사람들.txt', '제작진').map(([role, names]) => [role, names.split(/\s*,\s*/).filter(Boolean)]),
  }
}

const safe = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
// index.html 의 {{칸 이름}} 은 글로, {{칸 이름|줄}} 은 한 줄씩 나눈 글로 바뀐다
export function text() {
  let root
  return {
    name: 'text',
    configResolved(c) { root = c.root },
    resolveId(id) { if (id === 'virtual:text') return '\0virtual:text' },
    load(id) { if (id === '\0virtual:text') { FILES.forEach((f) => this.addWatchFile(path.join(root, '문구', f))); return `export default ${JSON.stringify(readText(root))}` } },
    transformIndexHtml: { order: 'pre', handler(html) {
      const { t, rows } = readText(root)
      return html.replace(/\{\{(.+?)(\|줄)?\}\}/g, (_, k, split) => { if (!(k in t)) throw new Error(`index.html: ${k} 칸이 없습니다.`); return split ? rows[k].map((s) => `<span>${safe(s)}</span>`).join('') : safe(t[k]) })
    } },
    hotUpdate({ file, timestamp }) {
      if (!FILES.some((f) => file.normalize('NFC').endsWith('/문구/' + f))) return
      const m = this.environment.moduleGraph.getModuleById('\0virtual:text')
      if (m) this.environment.moduleGraph.invalidateModule(m, new Set(), timestamp, true)
      this.environment.hot.send({ type: 'full-reload' })
      return []
    },
  }
}
