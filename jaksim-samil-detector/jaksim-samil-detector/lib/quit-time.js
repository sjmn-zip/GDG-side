// D 담당: 포기 시각 계산
// 같은 입력이면 항상 같은 seed가 나오므로, 다시 눌러도 결과가 널뛰지 않는다.

const HOUR = 60 * 60 * 1000;
const KST_OFFSET = 9 * HOUR; // 서버 시간대(UTC)와 관계없이 한국 시각으로 계산
const NEW_YEAR = Date.parse("2027-01-01T00:00:00+09:00");
const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

// 초까지 표시하기로 정하면 true로 바꾼다.
const SHOW_SECONDS = false;

// 문자열을 0 이상 2^32 미만의 정수로 바꾼다 (FNV-1a + 비트 섞기).
export function hashSeed(text) {
  let h = 0x811c9dc5;
  for (const char of text) {
    h = Math.imul(h ^ char.codePointAt(0), 0x01000193);
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

// 새해 전이면 1월 1일 0시, 새해가 지났으면 지금(정각으로 내림)부터 센다.
function getStart(now) {
  return Math.max(NEW_YEAR, Math.floor(now / HOUR) * HOUR);
}

// 포기까지 걸린 시간(hours)과 포기 시각(quitAt)을 정한다.
// 1시간 ~ maxHours 사이이며, 제곱을 써서 앞쪽(작심삼일 근처)에 더 몰리게 한다.
export function calcQuitTime(seed, maxHours, now = Date.now()) {
  const ratio = seed / 2 ** 32;
  const seconds = Math.floor((1 + (maxHours - 1) * ratio ** 2) * 3600);
  return {
    hours: seconds / 3600,
    quitAt: getStart(now) + seconds * 1000,
  };
}

// 예: "1월 4일(월) 오후 11시 12분"
export function formatQuitTime(quitAt, showSeconds = SHOW_SECONDS) {
  const kst = new Date(quitAt + KST_OFFSET);
  const hour = kst.getUTCHours();
  const date = `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일(${DAYS[kst.getUTCDay()]})`;
  const time = `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}시 ${kst.getUTCMinutes()}분`;
  return showSeconds ? `${date} ${time} ${kst.getUTCSeconds()}초` : `${date} ${time}`;
}
