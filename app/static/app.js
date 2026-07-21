// 통합 에이전트 실행 버튼 요소를 가져옵니다.
const button = document.getElementById("sendButton");
// 사용자 질문 입력 요소를 가져옵니다.
const message = document.getElementById("message");
// 최종 답변을 표시할 요소를 가져옵니다.
const answer = document.getElementById("answer");
// 선택된 실행 경로를 표시할 요소를 가져옵니다.
const route = document.getElementById("route");
// LangGraph 실행 추적을 표시할 요소를 가져옵니다.
const trace = document.getElementById("trace");

// 사용자가 실행 버튼을 눌렀을 때 비동기 요청을 수행합니다.
button.addEventListener("click", async () => {
    // 입력 질문의 앞뒤 공백을 제거합니다.
    const text = message.value.trim();
    // 질문이 비어 있으면 API를 호출하지 않고 안내합니다.
    if (!text) {
        answer.textContent = "질문을 입력하세요.";
        return;
    }
    // 중복 요청을 막기 위해 버튼을 비활성화합니다.
    button.disabled = true;
    // 실행 상태를 답변 영역에 표시합니다.
    answer.textContent = "실행 중...";
    // 이전 실행 경로를 초기화합니다.
    route.textContent = "-";
    // 이전 실행 추적을 초기화합니다.
    trace.textContent = "-";
    try {
        // FastAPI 통합 채팅 엔드포인트에 JSON POST 요청을 전송합니다.
        const response = await fetch("/api/v1/chat", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                message: text,
                provider: document.getElementById("provider").value,
                thread_id: document.getElementById("threadId").value.trim() || "business-session"
            })
        });
        // 응답 본문을 JSON 객체로 변환합니다.
        const data = await response.json();
        // HTTP 오류이면 FastAPI의 detail 메시지를 예외로 변환합니다.
        if (!response.ok) {
            throw new Error(data.detail || "요청 실패");
        }
        // 최종 답변을 화면에 표시합니다.
        answer.textContent = data.answer || "답변 없음";
        // LangGraph 분류 경로와 A2A 대상을 표시합니다.
        route.textContent = `${data.route || "-"} → ${data.target_agent || "-"}`;
        // 단계별 실행 추적을 줄바꿈 문자열로 변환해 표시합니다.
        trace.textContent = (data.trace || []).map((item) => `[${item.stage}] ${item.detail}`).join("\n") || "-";
    } catch (error) {
        // 네트워크 또는 서버 오류 메시지를 답변 영역에 표시합니다.
        answer.textContent = `오류: ${error.message}`;
    } finally {
        // 성공 또는 실패와 관계없이 다시 요청할 수 있도록 버튼을 활성화합니다.
        button.disabled = false;
    }
});

// Prompt Engineering 실습에 사용할 프리셋 목록입니다. 백엔드 /api/v1/prompt-lab/presets로 채워집니다.
let promptPresets = [];

// Prompt 유형 select와 실습에 필요한 입력/출력 요소를 가져옵니다.
const promptType = document.getElementById("promptType");
const systemPrompt = document.getElementById("systemPrompt");
const customInstruction = document.getElementById("customInstruction");
const promptMessage = document.getElementById("promptMessage");
const promptProvider = document.getElementById("promptProvider");
const temperatureInput = document.getElementById("temperature");
const topPInput = document.getElementById("topP");
const useFewShot = document.getElementById("useFewShot");
const runPromptButton = document.getElementById("runPromptButton");
const promptAnswer = document.getElementById("promptAnswer");
const promptMeta = document.getElementById("promptMeta");

// 선택된 Prompt 유형에 맞는 기본 System Prompt와 수행 지시문을 입력창에 채웁니다.
function applySelectedPreset() {
    const preset = promptPresets.find(
        (item) => item.value === promptType.value
    );

    if (!preset) {
        return;
    }

    systemPrompt.value = preset.system_prompt;
    customInstruction.value = preset.instruction;
}

// 선택값이 변경될 때마다 프리셋을 다시 채웁니다. 채워진 값은 이후 직접 수정할 수 있습니다.
promptType.addEventListener(
    "change",
    applySelectedPreset
);

// 페이지가 열릴 때 백엔드가 관리하는 프리셋 목록을 한 번 불러와 select와 동기화합니다.
async function loadPromptPresets() {
    try {
        const response = await fetch("/api/v1/prompt-lab/presets");
        promptPresets = await response.json();
        // 기본 선택값(basic)에 맞는 System Prompt/지시문을 바로 채워둡니다.
        applySelectedPreset();
    } catch (error) {
        promptAnswer.textContent = `프리셋을 불러오지 못했습니다: ${error.message}`;
    }
}

loadPromptPresets();

// Prompt 실행 버튼을 눌렀을 때 실습용 API를 호출합니다.
runPromptButton.addEventListener("click", async () => {
    // 테스트 질문의 앞뒤 공백을 제거합니다.
    const text = promptMessage.value.trim();
    // 질문이 비어 있으면 API를 호출하지 않고 안내합니다.
    if (!text) {
        promptAnswer.textContent = "테스트 질문을 입력하세요.";
        return;
    }
    // 중복 요청을 막기 위해 버튼을 비활성화합니다.
    runPromptButton.disabled = true;
    promptAnswer.textContent = "실행 중...";
    promptMeta.textContent = "-";
    try {
        // Prompt 유형, System Prompt/지시문(직접 수정한 값 포함), Temperature, Top_p, Few-shot 여부를 전달합니다.
        const response = await fetch("/api/v1/prompt-lab/run", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                message: text,
                prompt_type: promptType.value,
                system_prompt: systemPrompt.value,
                instruction: customInstruction.value,
                provider: promptProvider.value,
                temperature: parseFloat(temperatureInput.value),
                top_p: parseFloat(topPInput.value),
                use_few_shot: useFewShot.checked
            })
        });
        // 응답 본문을 JSON 객체로 변환합니다.
        const data = await response.json();
        // HTTP 오류이면 FastAPI의 detail 메시지를 예외로 변환합니다.
        if (!response.ok) {
            throw new Error(data.detail || "요청 실패");
        }
        // 최종 답변을 화면에 표시합니다.
        promptAnswer.textContent = data.answer || "답변 없음";
        // 실제로 적용된 설정을 함께 보여줘 Temperature/Top_p/System Prompt/Few-shot 비교가 가능하게 합니다.
        promptMeta.textContent = [
            `Prompt 유형: ${data.prompt_type}`,
            `공급자: ${data.provider}`,
            `Temperature: ${data.temperature}`,
            `Top_p: ${data.top_p}`,
            `Few-shot 사용: ${data.few_shot_used ? "예" : "아니오"}`,
            `System Prompt: ${data.system_prompt}`,
            `수행 지시문: ${data.instruction}`
        ].join("\n");
    } catch (error) {
        // 네트워크 또는 서버 오류 메시지를 답변 영역에 표시합니다.
        promptAnswer.textContent = `오류: ${error.message}`;
    } finally {
        // 성공 또는 실패와 관계없이 다시 요청할 수 있도록 버튼을 활성화합니다.
        runPromptButton.disabled = false;
    }
});
