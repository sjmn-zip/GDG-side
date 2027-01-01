// D 담당: 버튼, 화면 전환, 결과 표시

const $ = (id) => document.getElementById(id);

// data-screen 값이 name인 화면만 보여 준다: input, loading, result
function showScreen(name) {
  for (const screen of document.querySelectorAll("[data-screen]")) {
    screen.hidden = screen.dataset.screen !== name;
  }
}

function showError(message) {
  $("error").textContent = message;
  $("error").hidden = !message;
}

function showResult(result) {
  for (const key of ["quitTime", "grade", "reason", "basis", "comment"]) {
    // innerHTML 대신 textContent를 써서 AI가 만든 글이 HTML로 실행되지 않게 한다.
    $(key).textContent = result[key];
  }
  // 값이 비어 있으면 제목까지 함께 숨긴다.
  for (const key of ["quitTime", "grade", "basis"]) {
    $(`${key}-row`).hidden = !result[key];
  }
  showScreen("result");
}

$("goal-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  showError("");
  showScreen("loading");

  try {
    const response = await fetch("/api/judge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal: $("goal").value, profile: $("profile").value }),
    });
    const data = await response.json();
    if (response.ok) {
      showResult(data);
    } else {
      showScreen("input");
      showError(data.error);
    }
  } catch (error) {
    console.error(error);
    showScreen("input");
    showError("판독하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
  }
});

$("retry").addEventListener("click", () => {
  $("goal-form").reset();
  showScreen("input");
  $("goal").focus();
});
