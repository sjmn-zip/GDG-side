// D 담당: Gemini 호출
// 서버에서만 import한다. 브라우저 코드에서 쓰면 API key가 노출된다.

import { setTimeout as sleep } from "node:timers/promises";
import { SYSTEM_PROMPT, buildUserMessage } from "./prompt.js";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = 10000; // 재시도와 재생성까지 합친 제한 시간
const RETRY_DELAY_MS = 1000;
const MAX_REASON = 20;
const MAX_COMMENT = 30;

// 목표로 볼 수 없거나 부적절한 입력일 때 프롬프트가 쓰는 reason
export const REJECTED = "판독 불가";

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    reason: { type: "STRING" },
    basis: { type: "STRING" },
    comment: { type: "STRING" },
  },
  required: ["reason", "basis", "comment"],
  propertyOrdering: ["reason", "basis", "comment"],
};

// 성공하면 { reason, basis, comment }를 돌려주고, 문제가 있으면 throw한다.
// 글자 수를 넘으면 한 번만 다시 만든다.
export async function askGemini(goal, profile, quitTime) {
  const message = buildUserMessage(goal, profile, quitTime);
  const signal = AbortSignal.timeout(TIMEOUT_MS);

  const first = await requestResult(message, signal);
  if (isShortEnough(first)) return first;

  const second = await requestResult(message, signal);
  if (isShortEnough(second)) return second;

  throw new Error("재생성해도 글자 수를 넘었습니다");
}

// "판독 불가"는 글자 수를 넘어도 그대로 쓴다. fallback 사유로 바뀌면 안 되기 때문이다.
function isShortEnough({ reason, comment }) {
  return reason === REJECTED || (reason.length <= MAX_REASON && comment.length <= MAX_COMMENT);
}

async function callGemini(message, signal) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY가 없습니다");

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          { role: "user", parts: [{ text: message }] },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: "low" }, // A의 프롬프트 테스트와 같은 설정
        },
      }),
      signal,
    },
  );
}

async function requestResult(message, signal) {
  let response = await callGemini(message, signal);
  // 503은 Gemini 서버가 잠깐 붐빈다는 뜻이라, 조금 기다렸다가 한 번만 다시 시도한다.
  if (response.status === 503) {
    await sleep(RETRY_DELAY_MS, undefined, { signal });
    response = await callGemini(message, signal);
  }
  if (!response.ok) throw new Error(`Gemini 응답 오류: ${response.status}`);

  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const result = JSON.parse(parts.map((part) => part.text ?? "").join(""));
  const reason = (result.reason ?? "").trim();
  const basis = (result.basis ?? "").trim();
  const comment = (result.comment ?? "").trim();
  if (!reason || !comment) throw new Error("Gemini 응답에 빈 값이 있습니다");

  return {
    reason,
    // 성향이 없을 때 빈 문자열 대신 "(없음)"을 쓰는 경우가 있어 빈 값으로 맞춘다.
    basis: ["(없음)", "없음"].includes(basis) ? "" : basis,
    comment,
  };
}
