# 작심삼일 판독기 — A (문구)

새해 목표를 넣으면 포기 예정 시각을 초 단위로 알려 주는 서비스입니다.
A는 AI 프롬프트, 등급 이름, 비상용 사유를 맡습니다.

## 담당 파일

| 파일 | 내용 |
|---|---|
| `lib/prompt.js` | Gemini 시스템 프롬프트 (사유·근거·한마디 생성) |
| `data/grades.json` | 포기까지 걸린 시간 구간별 등급 |
| `data/reasons.json` | AI 실패 시 쓰는 범용 사유 |

## 작성 규칙

- 사유는 20자, 한마디는 30자 이내
- 정중한 공문서체로 약 올리기, 사람이 아닌 습관·상황을 겨냥
- 외모·체형·건강 상태 비하 금지
- `grades.json`은 `maxHours` 오름차순 유지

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
- `quitTime`은 Gemini를 호출하기 전에 계산해 `buildUserMessage(goal, profile, quitTime)`에 전달
