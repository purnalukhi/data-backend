from fastapi import APIRouter, HTTPException
from app.services.dataset_service import dataset_service
from app.services.gemini_service import gemini_service
from app.schemas.ai_schemas import AIInterpretRequest, AIChatRequest

router = APIRouter(prefix="/ai", tags=["AI Data Scientist"])

@router.post("/interpret")
async def interpret_module(payload: AIInterpretRequest):
    try:
        interpretation = gemini_service.interpret_module(
            topic=payload.topic,
            context_data=payload.context_data,
            user_prompt=payload.user_prompt
        )
        return interpretation
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/chat/{dataset_id}")
async def chat_assistant(dataset_id: str, payload: AIChatRequest):
    try:
        summary = dataset_service.get_summary(dataset_id)
        msg_dicts = [{"role": m.role, "content": m.content} for m in payload.messages]
        reply = gemini_service.chat(
            messages=msg_dicts,
            dataset_summary=summary,
            current_module=payload.current_module or "overview"
        )
        return reply
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
