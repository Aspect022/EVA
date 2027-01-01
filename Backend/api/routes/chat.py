import os
import json
import re
from pathlib import Path
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional

from Backend.config import settings
from Backend.agents.llm_core import get_llm
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage

router = APIRouter()

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    session_id: str
    messages: List[ChatMessage]

# What a reader may ask about. Chart code, file paths and settings stay out: they are long and answer nothing.
SECTIONS = {
    "user_intent": ("analytical_goal", "decision_supported", "stakeholder_type"),
    "dataset_identity": ("domain", "n_rows", "n_features", "row_meaning", "misinterpretation_risks"),
    "data_integrity": ("modifications",),
    "exploratory_findings": None,
    "hypotheses": ("hypotheses",),
    "feature_plan": ("overall_reasoning",),
    "dashboard_plan": ("kpis", "recommendations"),
}
NOT_NEEDED = re.compile(r"code|script|path|config|html|stdout|stderr")


def shorten(value, max_text=500, max_items=25):
    """Drop empty and technical parts, and cut very long ones."""
    if isinstance(value, str):
        return value if len(value) <= max_text else value[:max_text] + "..."
    if isinstance(value, list):
        return [shorten(item) for item in value[:max_items]]
    if isinstance(value, dict):
        return {k: shorten(v) for k, v in value.items() if v not in (None, "", [], {}) and not NOT_NEEDED.search(k)}
    return value


def describe_analysis(gal: dict) -> str:
    """The report and the decisions behind it, short enough to send with every question."""
    parts = []
    for name, fields in SECTIONS.items():
        section = gal.get(name)
        if isinstance(section, dict):
            section = shorten({k: v for k, v in section.items() if fields is None or k in fields})
            if section:
                parts.append(f"### {name}\n{json.dumps(section, ensure_ascii=False)}")
    report = (gal.get("report_memory") or {}).get("narrative")
    if report:
        parts.append(f"### Final report\n{report}")
    return "\n\n".join(parts)


@router.get("/sessions")
def get_available_sessions():
    """
    Returns a list of all available sessions and their basic info.
    """
    sessions_dir = Path("eva_sessions")
    if not sessions_dir.exists():
        return {"sessions": []}
        
    sessions = []
    for session_path in sessions_dir.iterdir():
        if session_path.is_dir():
            gal_path = session_path / "gal.json"
            try:
                gal_data = json.loads(gal_path.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            # Sessions that never got to an analysis have nothing to talk about
            if not (gal_data.get("exploratory_findings") or gal_data.get("report_memory")):
                continue

            snapshot = session_path / "dataset_snapshot"
            files = sorted(snapshot.glob("*.csv")) if snapshot.is_dir() else []
            sessions.append({
                "session_id": session_path.name,
                "name": files[0].stem.replace("-", " ").replace("_", " ") if files else "Dataset",
                "timestamp": gal_data.get("created_at") or "Unknown",
                "goal": (gal_data.get("user_intent") or {}).get("analytical_goal") or "Unknown Goal"
            })
            
    # Sort by timestamp descending if possible
    sessions.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    return {"sessions": sessions}


@router.post("/completions")
def chat_completion(request: ChatRequest):
    """
    Handles chat interaction using the context of a specific session.
    """
    # Only a plain session name, never a path to another folder
    if not re.fullmatch(r"[\w-]+", request.session_id):
        raise HTTPException(status_code=404, detail="Session not found")
    session_dir = Path("eva_sessions") / request.session_id
    
    if not session_dir.exists():
        raise HTTPException(status_code=404, detail="Session not found")
        
    # Compile entire session context into a system prompt
    context_parts = []
    
    # Load GAL
    gal_path = session_dir / "gal.json"
    if gal_path.exists():
        try:
            with open(gal_path, 'r', encoding='utf-8') as f:
                context_parts.append(describe_analysis(json.load(f)))
        except Exception:
            pass

    # Load Pipeline State
    state_path = session_dir / "pipeline_state.json"
    if state_path.exists():
         try:
             with open(state_path, 'r', encoding='utf-8') as f:
                 state_data = json.load(f)
                 context_parts.append(f"### Pipeline State:\n{json.dumps(state_data[-1] if isinstance(state_data, list) else state_data, indent=2)}")
         except Exception:
             pass

    # Load findings or visualizations if present
    findings_dir = session_dir / "findings"
    if findings_dir.exists() and findings_dir.is_dir():
         finding_files = list(findings_dir.glob("*.json"))
         if finding_files:
             context_parts.append("### Key Findings Available:")
             for ff in finding_files[:5]: # limit to avoid blowing up context
                 context_parts.append(f"- {ff.name}")

    if not context_parts:
        context_parts.append("This session currently has no active data or pipeline state logged.")

    system_context = "\n\n".join(context_parts)
    
    system_prompt = (
        "You are an expert AI Data Science Assistant embedded within the EVA Analytical OS dashboard.\n"
        "The user is asking questions about a specific data science session. "
        "You have full access to the context of this session below.\n\n"
        "Use this context to answer their questions accurately, clearly, and concisely. "
        "If they ask for insights, refer specifically to the data and goals defined in the context. "
        "If the context does not contain the answer, say so. "
        "Write plain sentences without markdown, at most 90 words.\n\n"
        "SESSION CONTEXT:\n"
        "===============\n"
        f"{system_context}\n"
        "===============\n"
    )
    
    # Construct LangChain messages
    lc_messages = [SystemMessage(content=system_prompt)]
    
    for msg in request.messages:
        if msg.role == "user":
            lc_messages.append(HumanMessage(content=msg.content))
        elif msg.role in ["assistant", "ai"]:
            lc_messages.append(AIMessage(content=msg.content))
            
    try:
        # Use the fast reasoning model for interactive chat
        llm = get_llm("fast_reasoning")
        
        # Override to enable streaming technically, though we'll return it all at once for simplicity first 
        # (Streaming via FastAPI involves StreamingResponse, which is doable but complex for MVP)
        result = llm.invoke(lc_messages)
        
        return {
            "role": "assistant",
            "content": result.content
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM Error: {str(e)}")
