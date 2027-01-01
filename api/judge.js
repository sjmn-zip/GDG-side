// D 담당: POST /api/judge (Vercel serverless function)
// 입력: { goal, profile }
// 출력: { quitTime, grade, reason, basis, comment } (형식은 README 참고)

import { readFileSync } from "node:fs";
import { REJECTED, askGemini } from "../lib/gemini.js";
import { calcQuitTime, formatQuitTime, hashSeed } from "../lib/quit-time.js";

const grades = JSON.parse(readFileSync(new URL("../data/grades.json", import.meta.url), "utf8"));
const reasons = JSON.parse(readFileSync(new URL("../data/reasons.json", import.meta.url), "utf8"));

const MAX_GOAL = 100;
const MAX_PROFILE = 300;

// 프롬프트의 <<<성향>>> 구분자를 입력으로 흉내 내지 못하게 지운다.
function clean(value) {
  return typeof value === "string" ? value.replace(/<{3,}|>{3,}/g, "").trim() : "";
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const goal = clean(body?.goal);
  const profile = clean(body?.profile);

  if (!goal) {
    return Response.json({ error: "목표를 입력해 주세요." }, { status: 400 });
  }
  if (goal.length > MAX_GOAL || profile.length > MAX_PROFILE) {
    return Response.json(
      { error: `목표는 ${MAX_GOAL}자, 성향은 ${MAX_PROFILE}자까지 입력할 수 있어요.` },
      { status: 400 },
    );
  }

  // 시각과 등급은 Gemini가 아니라 여기서 정한다.
  const seed = hashSeed(`${goal}\n${profile}`);
  const { hours, quitAt } = calcQuitTime(seed, grades.at(-1).maxHours);
  const quitTime = formatQuitTime(quitAt);
  const grade = grades.find((item) => hours < item.maxHours);

  let text;
  try {
    text = await askGemini(goal, profile, quitTime);
  } catch (error) {
    console.error("Gemini 실패, fallback 사용:", error.message);
    text = { reason: reasons[seed % reasons.length], basis: "", comment: grade.comment };
  }

  // 거절된 목표에는 포기 시각과 등급을 주지 않는다.
  if (text.reason === REJECTED) {
    return Response.json({ quitTime: "", grade: "", ...text });
  }
  return Response.json({ quitTime, grade: grade.name, ...text });
}
