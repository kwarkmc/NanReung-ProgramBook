// 색은 여기서만 정한다. 화면과 3D가 함께 바뀐다. 모두 완성 포스터에서 쟀다 (docs/poster.md)
// night 왼쪽의 남빛 어둠, earth 빛이 스민 흙빛, amber 빛줄기, blood 는 '유혈' 글자에만 쓴다
export const palette = { night: '#03090d', earth: '#2b1f17', amber: '#d08a48', bone: '#f4efe6', mist: '#b0a598', blood: '#a3141f' }
for (const k of ['night', 'amber', 'blood', 'bone', 'mist']) document.documentElement.style.setProperty('--' + k, palette[k])
