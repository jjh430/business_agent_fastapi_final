# -*- coding: utf-8 -*-
"""Prompt Engineering 실습(Prompt 유형 · Temperature · Top_p · Few-shot 비교) 서비스입니다."""

# System/Human/AI 메시지를 명시적으로 구성하기 위해 langchain_core 메시지 타입을 가져옵니다.
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage
# 공급자별 Chat 모델 생성 함수를 가져옵니다.
from app.core.common import get_chat
# 공급자별 응답 형식을 공통 문자열로 변환하는 함수를 가져옵니다.
from app.services.message_utils import extract_text

# 프론트 select 태그(#promptType)의 value와 1:1로 매칭되는 프롬프트 유형별 기본값입니다.
PROMPT_PRESETS: list[dict[str, str]] = [
    {
        "value": "basic",
        "label": "기본 Prompt",
        "system_prompt": "당신은 사용자의 질문에 답하는 어시스턴트입니다.",
        "instruction": "다음 질문에 답변하세요.",
    },
    {
        "value": "expert",
        "label": "전문가 Prompt",
        "system_prompt": "당신은 20년 경력의 이커머스 경영 컨설턴트입니다. 데이터와 전문 용어를 근거로 정확하고 통찰력 있는 답변을 제공하세요.",
        "instruction": "전문가 관점에서 근거를 들어 답변하세요.",
    },
    {
        "value": "friendly",
        "label": "친절한 설명 Prompt",
        "system_prompt": "당신은 친절하고 상냥한 튜터입니다. 어려운 용어는 쉬운 비유로 풀어서 초보자도 이해할 수 있게 설명하세요.",
        "instruction": "친절하고 쉬운 말로 설명해 주세요.",
    },
    {
        "value": "step_by_step",
        "label": "단계별 사고 Prompt",
        "system_prompt": "당신은 논리적으로 사고하는 어시스턴트입니다. 결론을 내리기 전에 생각 과정을 번호를 매겨 단계별로 보여주세요.",
        "instruction": "먼저 단계별로 사고 과정을 보여준 뒤 마지막 줄에 최종 답을 정리하세요.",
    },
    {
        "value": "json",
        "label": "JSON 출력 Prompt",
        "system_prompt": "당신은 오직 유효한 JSON으로만 응답하는 어시스턴트입니다. 설명 문장 없이 JSON 객체만 출력하세요.",
        "instruction": 'answer와 reasoning 키를 가진 JSON 객체로만 답변하세요. 예: {"answer": "...", "reasoning": "..."}',
    },
]

# prompt_type 문자열로 프리셋을 바로 찾기 위한 조회용 딕셔너리를 만듭니다.
_PRESET_BY_VALUE = {item["value"]: item for item in PROMPT_PRESETS}

# Few-shot Prompt 비교 실습에 사용할 매출 도메인 예시 질의응답입니다.
FEW_SHOT_EXAMPLES: list[tuple[str, str]] = [
    ("2026-01 매출 상황 알려줘", "2026-01 총매출은 12,000,000원이며 전월 대비 5.2% 증가했습니다. 주요 성장 카테고리는 뷰티입니다."),
    ("2026-02 매출 상황 알려줘", "2026-02 총매출은 13,500,000원이며 전월 대비 12.5% 증가했습니다. 주요 성장 카테고리는 패션입니다."),
]


def get_presets() -> list[dict[str, str]]:
    """프론트 select 태그를 채울 프롬프트 프리셋 목록을 반환합니다."""
    # 백엔드를 프리셋의 단일 출처로 유지해 프론트와 값이 어긋나지 않게 합니다.
    return PROMPT_PRESETS


def run_prompt_experiment(
    message: str,
    prompt_type: str,
    system_prompt: str,
    instruction: str,
    provider: str,
    temperature: float,
    top_p: float,
    use_few_shot: bool,
) -> dict[str, object]:
    """선택한 Prompt 유형·Temperature·Top_p·Few-shot 설정으로 LLM을 실행합니다."""
    # 알 수 없는 prompt_type이 와도 기본 Prompt로 안전하게 대체합니다.
    preset = _PRESET_BY_VALUE.get(prompt_type, PROMPT_PRESETS[0])
    # 프론트에서 직접 수정한 System Prompt/지시문이 있으면 그 값을 우선 사용합니다.
    resolved_system = (system_prompt or preset["system_prompt"]).strip()
    resolved_instruction = (instruction or preset["instruction"]).strip()

    # System Prompt 비교 실습을 위해 항상 System 메시지를 가장 먼저 넣습니다.
    messages: list[BaseMessage] = [SystemMessage(content=resolved_system)]

    # Few-shot Prompt 비교 실습을 위해 체크했을 때만 예시 대화를 추가합니다.
    if use_few_shot:
        for question, answer in FEW_SHOT_EXAMPLES:
            messages.append(HumanMessage(content=question))
            messages.append(AIMessage(content=answer))

    # 수행 지시문과 실제 사용자 질문을 하나의 메시지로 결합합니다.
    messages.append(HumanMessage(content=f"{resolved_instruction}\n\n질문: {message}"))

    # Temperature 비교, Top_p 비교 실습을 위해 두 값을 그대로 모델 생성에 전달합니다.
    llm = get_chat(provider=provider, temperature=temperature, top_p=top_p)
    # 구성한 메시지 그대로 호출해 응답을 받습니다.
    response = llm.invoke(messages)

    # 결과와 함께 실제 적용된 값을 반환해 화면에서 비교할 수 있게 합니다.
    return {
        "answer": extract_text(response),
        "prompt_type": prompt_type,
        "system_prompt": resolved_system,
        "instruction": resolved_instruction,
        "provider": provider,
        "temperature": temperature,
        "top_p": top_p,
        "few_shot_used": use_few_shot,
    }