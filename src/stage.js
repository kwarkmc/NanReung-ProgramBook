// 기기별 연출. 두 표는 서로 독립이다. 한쪽을 고쳐도 다른 쪽은 바뀌지 않는다.
// [구간 id, 구간 안의 위치 0~1, 바뀌는 값]. 적지 않은 값은 앞의 값을 이어받는다.
// 가면: x y z 위치, s 크기, rx ry rz 기울기, show 드러난 정도
// lit 무대 조명. 0.3 아래로 내려가면 암전이라 가면과 천은 윤곽만 남는다. 가면의 뒤쪽은 만들어 둔 것이 없어, 돌아설 때는 조명을 함께 끈다
// reach 붉은 천이 펼쳐진 길이, leave 천이 바람에 날아간 정도, cx cy cs 천의 자리와 크기
// light 0 어둠 1 눈밭, haze 안개, dark 전체 어둠, amt 재와 눈의 양, fly 나비 떼, solo 나비 한 마리
const start = { x: 0, y: 0, z: 0, s: 4, rx: 0, ry: 0, rz: 0, show: 1, lit: 1, reach: 1, leave: 0, cx: 0, cy: 0, cs: 1, light: 0, haze: 1, dark: 0, amt: 0.35, burn: 0, fly: 0, solo: 0, bx: 0, by: 0 }

export const desktop = {
  title: { x: -2.95, y: 0.3, h: 3.5 }, look: 0.3,
  keys: [
    ['hero', 0, { ...start, x: 1.45, y: -0.12, s: 4.5, rx: 0.06, ry: -0.36, rz: -0.03 }],
    // 가면이 가운데로 와 마주 본다
    ['gate', 0, { x: 0.7, z: 1.2, ry: -0.2, burn: 0.7 }],
    ['gate', 0.1, { x: 0, y: 0.05, z: 2.2, s: 4.8, rx: 0, ry: 0, rz: 0, burn: 1 }],
    // 쓰려는 듯 돌아서고, 그와 함께 조명이 꺼진다. 옆모습을 지날 즈음에는 윤곽만 남는다
    ['gate', 0.3, { z: 3.2, s: 5.2, ry: 2.2, lit: 0, haze: 0.6 }],
    // 암전. 어둠 속에 흰 나비 한 마리
    ['gate', 0.4, { ry: 2.6, show: 0, dark: 1, reach: 0, haze: 0.35, bx: 2.9, by: 0.9 }],
    ['gate', 0.55, { solo: 1 }],
    ['gate', 0.88, { solo: 1, bx: 0.6, by: 1.5 }],
    ['gate', 1, { solo: 0, by: 3.4, dark: 0.4, amt: 0.2, lit: 1, x: -3.1, y: -0.75, z: -0.6, s: 3.4, ry: 0.3 }],
    ['warning', 0.5, { dark: 0 }],
    ['synopsis', 0, { show: 0 }],
    ['synopsis', 0.15, { show: 1, haze: 0.8 }],
    ['synopsis', 0.85, { show: 1, ry: 0.85, rx: 0.08 }],
    ['synopsis', 1, { show: 0, haze: 0.3 }],
    // 맺음: 벗는다. 어둠 속에서 가면이 돌아 나와 마주 보고, 그와 함께 조명이 들어온다
    ['credits', 1, { haze: 0.8, amt: 0.4, lit: 0, x: 0, y: 0.15, z: 3.2, s: 5.2, rx: 0, ry: -2.2, rz: 0, cx: 0, cy: 0.4 }],
    ['end', 0.05, { show: 1, reach: 1 }],
    ['end', 0.24, { z: 2.4, s: 4.8, rx: 0.05, ry: 0, lit: 1 }],
    ['end', 0.3, { ry: -0.12, rz: 0.04 }],
    // 놓는다. 앞으로 기울고 구르며 떨어져 눈밭에 눕는다. 뒤쪽은 보이지 않는다
    ['end', 0.39, { x: 1.3, y: -0.5, z: 1.4, s: 4.5, rx: 0.8, ry: -0.5, rz: -0.9, leave: 0.2 }],
    ['end', 0.46, { x: 2.0, y: -1.3, z: 0.6, s: 4.2, rx: -0.42, ry: -0.45, rz: -0.5, leave: 0.35 }],
    ['end', 0.5, { y: -1.18, rx: -0.35, rz: -0.42 }],
    ['end', 0.7, { light: 1, leave: 1, fly: 0.62, amt: 0.6 }],
    ['end', 1, { fly: 1, reach: 0, y: -1.26 }],
  ],
}

export const mobile = {
  title: { x: -0.25, y: -0.95, h: 2.35 }, look: 0.18,
  keys: [
    ['hero', 0, { ...start, x: 0.06, y: 1.05, s: 2.6, rx: 0.06, ry: -0.24, rz: -0.03, cx: -1.0, cy: 0.9, cs: 0.72 }],
    ['gate', 0, { y: 0.7, z: 1.2, burn: 0.7 }],
    ['gate', 0.1, { x: 0, y: 0.3, z: 0.8, rx: 0, ry: 0, rz: 0, burn: 1 }],
    ['gate', 0.3, { z: 1.4, ry: 2.2, lit: 0, haze: 0.6 }],
    ['gate', 0.4, { ry: 2.6, show: 0, dark: 1, reach: 0, haze: 0.35, bx: 0.7, by: 1.6 }],
    ['gate', 0.55, { solo: 1 }],
    ['gate', 0.88, { solo: 1, bx: -0.3, by: 2.0 }],
    ['gate', 1, { solo: 0, by: 3.6, dark: 0.4, amt: 0.2, lit: 1 }],
    ['warning', 0.5, { dark: 0 }],
    // 글과 겹치지 않게 본문에서는 가면을 두지 않는다
    ['credits', 1, { haze: 0.8, amt: 0.4, lit: 0, x: 0, y: 0.5, z: 1.4, rx: 0, ry: -2.2, rz: 0, cx: -1.2, cy: 0.7 }],
    ['end', 0.05, { show: 1, reach: 1 }],
    ['end', 0.24, { z: 1, rx: 0.05, ry: 0, lit: 1 }],
    ['end', 0.3, { ry: -0.12, rz: 0.04 }],
    ['end', 0.39, { x: 0.2, y: -0.7, z: 0.8, rx: 0.8, ry: -0.4, rz: -0.9, leave: 0.2 }],
    ['end', 0.46, { x: 0.3, y: -2.05, z: 0.4, s: 2.7, rx: -0.42, ry: -0.35, rz: -0.5, leave: 0.35 }],
    ['end', 0.5, { y: -1.95, rx: -0.35, rz: -0.42 }],
    ['end', 0.7, { light: 1, leave: 1, fly: 0.62, amt: 0.6 }],
    ['end', 1, { fly: 1, reach: 0, y: -2.05 }],
  ],
}
