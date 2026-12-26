// 저장: 모든 데이터(사진 포함)는 이 브라우저의 localStorage 에만 남는다.
const KEY = 'photo-crane-v1'
export const state = { total: 0, spent: 0, album: {}, customs: [], music: true, sound: true, guide: true, seenHelp: false }
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')) } catch {}
// 하던 판(기계 안 인형 위치)은 자주 저장하므로 사진이 든 본 데이터와 따로 둔다
const RUN = 'photo-crane-run-v2'
export const loadRun = () => { try { return JSON.parse(localStorage.getItem(RUN)) } catch { return null } }
export const saveRun = run => { try { run ? localStorage.setItem(RUN, JSON.stringify(run)) : localStorage.removeItem(RUN) } catch {} }
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true } catch { return false }
}
