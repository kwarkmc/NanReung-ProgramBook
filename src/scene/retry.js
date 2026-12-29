// 공연장처럼 회선이 붐비는 곳에서 한 번 끊겨도 장면을 포기하지 않는다
export async function retry(get, times = 4) {
  for (let i = 1; ; i++) {
    try { return await get() } catch (e) {
      if (i >= times) throw e
      await new Promise((r) => setTimeout(r, 500 * 2 ** i))
    }
  }
}
