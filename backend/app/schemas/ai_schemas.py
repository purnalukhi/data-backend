from typing import Any, Dict, List, Optional
from pydantic import BaseModel

class AIInterpretRequest(BaseModel):
    topic: str  # 'dataset_overview', 'data_quality', 'cleaning', 'eda', 'hypothesis', 'ml_results'
    context_data: Dict[str, Any]
    user_prompt: Optional[str] = None

class AIInterpretResponse(BaseModel):
    summary: str
    insights: List[str]
    warnings_or_risks: List[str]
    suggested_actions: List[str]

class AIChatMessage(BaseModel):
    role: str  # 'user', 'assistant', 'system'
    content: str

class AIChatRequest(BaseModel):
    messages: List[AIChatMessage]
    current_module: Optional[str] = "overview"

class AIChatResponse(BaseModel):
    response: str
    suggested_followups: List[str]
