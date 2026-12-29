// 색은 여기서만 정한다. 화면과 3D가 함께 바뀐다.
// night: 본문의 바탕, day: 가면이 떨어진 뒤의 바탕. blood는 천, 실, 나비에만 쓴다.
export const palettes = {
  ash: { night: '#0e0d0d', nightHaze: '#2b2927', day: '#dcdad6', dayHaze: '#f1f0ed', mask: '#8d8882', blood: '#a3141f', bone: '#ece7e0', mist: '#a8a29c', ink: '#1a1918', soot: '#5f5a56' },
  snow: { night: '#dcdad6', nightHaze: '#f1f0ed', day: '#f1f0ed', dayHaze: '#ffffff', mask: '#5b5754', blood: '#8c1620', bone: '#1a1918', mist: '#5f5a56', ink: '#1a1918', soot: '#5f5a56', bright: true },
  gold: { night: '#110c09', nightHaze: '#33261a', day: '#ebe2d2', dayHaze: '#f6f0e4', mask: '#b08a4c', blood: '#6b1516', bone: '#ebe2d2', mist: '#b3a083', ink: '#1c140d', soot: '#66553f' },
  wine: { night: '#1d090c', nightHaze: '#4b1a21', day: '#e6dcd9', dayHaze: '#f5efed', mask: '#8f6f6c', blood: '#8a2532', bone: '#eee6e2', mist: '#b79b98', ink: '#260d11', soot: '#6e5250' },
}
const ask = import.meta.env.DEV && new URLSearchParams(location.search).get('palette')
export const palette = palettes[ask] ?? palettes.ash
for (const k of ['night', 'day', 'blood', 'bone', 'mist', 'ink', 'soot']) document.documentElement.style.setProperty('--' + k, palette[k])
