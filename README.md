# 작심삼일 판독기

새해 목표를 넣으면 포기 예정 시각을 초 단위로 알려 주는 서비스입니다.
"나에 대한 설명"을 함께 넣으면 AI가 그 사람의 성향에 맞춘 포기 사유를 만듭니다.

## 역할

| 역할 | 담당 | 파일 |
|---|---|---|
| A (@sjmn-zip) | AI 프롬프트, 등급 이름, 비상용 사유 | `lib/prompt.js`, `data/grades.json`, `data/reasons.json` |
| D (@MichaelHasTaken) | 화면 전환, 포기 시각 계산, AI 호출, 배포 | `api/judge.js`, `lib/quit-time.js`, `lib/gemini.js`, `app.js`, `index.html` (임시 화면) |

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



## 문구 작성 규칙 (A)

- 사유는 20자, 한마디는 30자 이내
- 정중한 공문서체로 약 올리기, 사람이 아닌 습관·상황을 겨냥
- 외모·체형·건강 상태 비하 금지

## 결과 데이터 형식

기능(D)이 화면(C)에 넘기는 값입니다. C는 아래 예시로 화면을 먼저 만들 수 있습니다.

```json
{
  "quitTime": "1월 4일(월) 오후 11시 12분",
  "grade": "작심일주",
  "reason": "나스닥 개장 기다리다 포기",
  "basis": "저녁형 + 해외 주식 관심",
  "comment": "헬스장 사장님이 감사 인사를 전해 오셨습니다."
}
```

| key | 내용 | 만드는 곳 | AI 실패 시 |
|---|---|---|---|
| `quitTime` | 포기 예정 시각 (요일 포함) | D의 코드 | 동일 |
| `grade` | 등급 이름 | D의 코드 (`grades.json`의 `name`) | 동일 |
| `reason` | 포기 사유, 20자 이내 | Gemini | `reasons.json`에서 하나 선택 |
| `basis` | 판독 근거, 30자 이내 | Gemini | 빈 문자열 |
| `comment` | 한마디, 30자 이내 | Gemini | `grades.json`의 `comment` |

- `basis`는 성향을 입력하지 않으면 빈 문자열이므로, 화면에서는 값이 있을 때만 표시
- `reason`이 "판독 불가"이면 `quitTime`과 `grade`도 빈 문자열이므로, 마찬가지로 값이 있을 때만 표시
- `reason` 20자나 `comment` 30자를 넘으면 한 번만 다시 만들고, 또 넘으면 AI 실패로 처리 ("판독 불가"는 예외)
- `quitTime`은 Gemini를 호출하기 전에 계산해 `buildUserMessage(goal, profile, quitTime)`에 전달
