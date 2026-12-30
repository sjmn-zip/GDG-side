# 작심삼일 판독기

새해 목표를 넣으면 포기 예정 시각을 초 단위로 알려 주는 서비스입니다.
"나에 대한 설명"을 함께 넣으면 AI가 그 사람의 성향에 맞춘 포기 사유를 만듭니다.

## 역할

| 역할 | 담당 | 파일 |
|---|---|---|
| A (@sjmn-zip) | AI 프롬프트, 등급 이름, 비상용 사유 | `lib/prompt.js`, `data/grades.json`, `data/reasons.json` |
| D (@MichaelHasTaken) | 화면 전환, 포기 시각 계산, AI 호출, 배포 | `js/`, `api/` |

## 동작 흐름

```
[목표 + 성향 입력]
  → D: 포기 시각 계산 → grades.json으로 등급 결정
  → D: prompt.js로 메시지를 만들어 Gemini 호출 → 사유·근거·한마디
       └ 실패하면 reasons.json에서 사유 선택
```

## A ↔ D 연결 규칙

이 규칙을 바꿀 때는 README를 먼저 고치고 서로 알립니다.

**`lib/prompt.js`**

```js
import { SYSTEM_PROMPT, buildUserMessage } from "../lib/prompt.js";

buildUserMessage(goal, profile, quitTime);
// quitTime 형식: "1월 4일(월) 오후 11시 12분"
// profile이 비어 있으면 "(없음)"으로 처리됨
```

**AI 응답** (Gemini `responseSchema`에 세 필드 모두 지정)

```json
{
  "reason": "포기 사유 (20자 이내)",
  "basis": "판독 근거 (30자 이내, 성향이 없으면 빈 문자열)",
  "comment": "판독관 한마디 (30자 이내)"
}
```

**`data/grades.json`**: `maxHours` 오름차순 배열입니다. 포기까지 걸린 시간보다 `maxHours`가 큰 첫 항목이 등급이 됩니다.

```json
{ "maxHours": 72, "name": "정통 작심삼일", "comment": "전통을 정확히 계승했습니다." }
```

**`data/reasons.json`**: 문자열 배열입니다. AI 호출이 실패하면 여기서 하나를 골라 `reason`으로 씁니다.

## 작업 방식

- 브랜치는 A가 `a/작업내용`, D가 `d/작업내용`으로 만들고 PR로 `main`에 합칩니다.
- 각자 자기 파일만 수정합니다. 상대 파일을 고쳐야 하면 PR에 이유를 남깁니다.
- API 키는 `.env.local`과 Vercel 환경변수에만 두고 커밋하지 않습니다.

## 문구 작성 규칙 (A)

- 사유는 20자, 한마디는 30자 이내
- 정중한 공문서체로 약 올리기, 사람이 아닌 습관·상황을 겨냥
- 외모·체형·건강 상태 비하 금지
