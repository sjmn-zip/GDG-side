// D 담당: Gemini 호출
// 서버에서만 import한다. 브라우저 코드에서 쓰면 API key가 노출된다.

import { SYSTEM_PROMPT, buildUserMessage } from "./prompt.js";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = 8000;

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
export async function askGemini(goal, profile, quitTime) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY가 없습니다");

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          { role: "user", parts: [{ text: buildUserMessage(goal, profile, quitTime) }] },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (!response.ok) throw new Error(`Gemini 응답 오류: ${response.status}`);

  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const result = JSON.parse(parts.map((part) => part.text ?? "").join(""));
  if (!result.reason || !result.comment) throw new Error("Gemini 응답에 빈 값이 있습니다");

  // 성향이 없을 때 빈 문자열 대신 "(없음)"을 쓰는 경우가 있어 빈 값으로 맞춘다.
  const basis = (result.basis ?? "").trim();
  return {
    reason: result.reason,
    basis: ["(없음)", "없음"].includes(basis) ? "" : basis,
    comment: result.comment,
  };
}
