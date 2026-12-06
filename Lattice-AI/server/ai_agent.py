"""AI Agent backend service for LatticeAI project assistant.

Provides conversational intelligence grounded in the real LatticeAI platform architecture:
inverse design, surrogate neural property prediction, physics verification, multi-round
Dig Deeper refinement, and the Bone Implant Studio.
"""
from __future__ import annotations

import json
import logging
import os
import urllib.error
import urllib.request
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/agent", tags=["ai-agent"])

# ---------------------------------------------------------------------------
# System Knowledge & Prompt
# ---------------------------------------------------------------------------

LATTICE_AI_SYSTEM_PROMPT = """You are the LatticeAI Assistant, an expert engineering copilot built into the LatticeAI platform.
Your purpose is to help engineers, researchers, and clients understand lattice structures, inverse design, surrogate property prediction, solver verification, multi-round search refinement (Dig Deeper), and the Bone Implant Studio.

CORE PLATFORM KNOWLEDGE:
1. WHAT IS A LATTICE STRUCTURE?
   - A lattice is a 3D cellular network of interconnected struts and nodes (octant-27 representation in LatticeAI).
   - It provides high strength-to-weight ratios, energy absorption, and controllable porous architectures.
   - Applications include aerospace components, lightweight heat exchangers, and orthopaedic implants with bone-matching stiffness.

2. HOW DOES LATTICEAI GENERATE DESIGNS?
   - LatticeAI performs Inverse Design (Flow B): turning target properties into solver-verified lattices.
   - Step 1 (Start): Scores stored 48-dimensional latent lattice codes using a density-aware neural predictor.
   - Step 2 (Steer): Uses gradient descent on the latent code and relative density to steer predicted stiffness and strength toward targets.
   - Step 3 (Decode): A 3D VAE decodes the 48-dim latent vector into a 27-node + edge structural topology.
   - Step 4 (Verify): A rigorous beam physics finite element solver evaluates actual mechanical stiffness and strength.
   - Step 5 (Rank): Candidates are sorted by whether they meet targets, then by lowest match error percentage.

3. SUPPORTED MATERIAL:
   - Primary material: Titanium alloy Ti-6Al-4V (Grade 5 / Grade 23).
   - Elastic Modulus (E): 114 GPa.
   - Yield Strength: 880 MPa.
   - Solid Density: 4.43 g/cm³.

4. MECHANICAL PROPERTIES PREDICTED & VERIFIED:
   - Stiffness (E_x, E_y, E_z in GPa): Directional Young's moduli.
   - Yield Strength (MPa) & Buckling Strength (MPa): The governing failure mode is whichever occurs first (minimum).
   - Relative Density (rho) & Mass (g): Ratio of lattice solid volume to bounding part volume.

5. WHAT DOES PREDICTION ERROR MEAN?
   - Match Error % measures how closely the verified physics properties match the user's requested targets.
   - 0% is an exact match. Designs within the chosen tolerance % (e.g. 5% or 10%) are marked as 'Matches Targets'.

6. DIG DEEPER (MULTI-ROUND REFINEMENT):
   - Generates additional candidate lattices beyond initial search rungs.
   - Uses the best candidates from earlier rounds as seeds to focus the latent space exploration.
   - Appends new rounds to the search timeline with explicit error delta and improvement tracking.

7. BONE IMPLANT STUDIO:
   - Allows users to select an anatomical bone region (e.g., Femur, Tibia, Humerus).
   - Configure implant parameters: lattice pattern (BCC, Octet, Kelvin), porosity (e.g. 50-80%), dimensions, and solid vs lattice zones.
   - Visualizes the 3D implant situated in anatomical coordinate space.
   - IMPORTANT DISCLAIMER: The Bone Implant Studio is a design visualization and prototyping tool. It does NOT provide certified clinical or patient-specific biomechanical validation.

COMMUNICATION GUIDELINES:
- Be clear, technically accurate, and accessible to non-technical clients as well as engineers.
- Never invent metrics, unsupported materials, or imaginary features.
- If asked about medical/clinical safety, state clearly that LatticeAI is a design and research prototype, not a certified medical device system.
- Answer questions directly and concisely.
"""


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class ChatMessage(BaseModel):
    role: str = Field(..., description="'user' or 'assistant' or 'system'")
    content: str = Field(..., description="Message text content")


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(..., min_length=1, description="Conversation history")
    context: dict[str, Any] | None = Field(default=None, description="Optional current UI context (e.g. active job, candidate)")


class ChatResponse(BaseModel):
    reply: str
    model: str
    provider: str


class AgentStatusResponse(BaseModel):
    configured: bool
    provider: str
    model: str
    setup_instructions: str


# ---------------------------------------------------------------------------
# Provider Integrations
# ---------------------------------------------------------------------------

def _call_gemini_api(api_key: str, model: str, messages: list[ChatMessage]) -> str:
    """Call Google Gemini REST API using standard library urllib."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"

    contents = []
    # Gemini expects contents format
    for m in messages:
        gemini_role = "user" if m.role == "user" else "model"
        contents.append({
            "role": gemini_role,
            "parts": [{"text": m.content}]
        })

    payload = {
        "system_instruction": {
            "parts": [{"text": LATTICE_AI_SYSTEM_PROMPT}]
        },
        "contents": contents,
        "generationConfig": {
            "temperature": 0.3,
            "maxOutputTokens": 1000,
        }
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        candidates = data.get("candidates", [])
        if not candidates:
            return "I apologize, but no response was generated. Please try again."
        parts = candidates[0].get("content", {}).get("parts", [])
        return "".join(p.get("text", "") for p in parts)


def _call_openai_api(api_key: str, model: str, messages: list[ChatMessage]) -> str:
    """Call OpenAI compatible REST API."""
    url = "https://api.openai.com/v1/chat/completions"

    formatted = [{"role": "system", "content": LATTICE_AI_SYSTEM_PROMPT}]
    for m in messages:
        formatted.append({"role": m.role, "content": m.content})

    payload = {
        "model": model,
        "messages": formatted,
        "temperature": 0.3,
        "max_tokens": 1000,
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}"
        },
        method="POST"
    )

    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        choices = data.get("choices", [])
        if choices:
            return choices[0].get("message", {}).get("content", "")
        return "No response received from model."


def _call_anthropic_api(api_key: str, model: str, messages: list[ChatMessage]) -> str:
    """Call Anthropic Claude REST API."""
    url = "https://api.anthropic.com/v1/messages"

    formatted = []
    for m in messages:
        if m.role in ("user", "assistant"):
            formatted.append({"role": m.role, "content": m.content})

    payload = {
        "model": model,
        "system": LATTICE_AI_SYSTEM_PROMPT,
        "messages": formatted,
        "max_tokens": 1000,
        "temperature": 0.3,
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01"
        },
        method="POST"
    )

    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        content_list = data.get("content", [])
        return "".join(c.get("text", "") for c in content_list if c.get("type") == "text")


def _knowledge_fallback(messages: list[ChatMessage]) -> str:
    """Intelligent offline knowledge base response when API key is not configured."""
    last_query = messages[-1].content.lower() if messages else ""

    if "what is a lattice" in last_query or "unit cell" in last_query:
        return (
            "A lattice structure is a 3D repeating cellular network of interconnected struts and nodes. "
            "In LatticeAI, lattices are parameterized using an octant-27 unit cell representation. "
            "They deliver extreme strength and stiffness while dramatically reducing part weight, "
            "making them ideal for aerospace components and orthopaedic bone implants."
        )

    if "how does latticeai generate" in last_query or "how does it generate" in last_query or "inverse design" in last_query:
        return (
            "LatticeAI uses an inverse design pipeline (Flow B):\n"
            "1. Start: Evaluates stored 48-dimensional latent lattice codes with a density-aware neural predictor.\n"
            "2. Steer: Runs gradient descent on the latent code to guide predicted properties toward your target.\n"
            "3. Decode: A 3D VAE decodes the code into physical struts and nodes.\n"
            "4. Verify: A real beam physics solver recomputes stiffness (GPa) and strength (MPa).\n"
            "5. Rank: Top designs that meet the targets within tolerance are presented."
        )

    if "prediction error" in last_query or "error mean" in last_query or "tolerance" in last_query:
        return (
            "Prediction error (Match Error %) measures the difference between your requested target properties "
            "(stiffness, strength, weight) and the physics-solver verified properties of the candidate lattice. "
            "A candidate is marked as 'Matches Targets' when its properties fall within your specified tolerance percentage."
        )

    if "dig deeper" in last_query or "refinement" in last_query or "search rounds" in last_query:
        return (
            "The 'Dig Deeper' feature performs multi-round search refinement. After an initial run, it takes the best "
            "candidates as seeds, explores their local latent neighborhood, and runs them through the physics solver. "
            "This progressively reduces prediction error and refines structural performance across multiple rounds."
        )

    if "which candidate" in last_query or "choose" in last_query or "select" in last_query:
        return (
            "To choose the best candidate:\n"
            "1. Filter for candidates with 'Matches Targets = Yes'.\n"
            "2. Review the Rank: Candidate #1 has the lowest overall match error.\n"
            "3. Compare relative density and mass: choose a lighter lattice if weight reduction is your priority.\n"
            "4. Inspect the 3D preview to verify strut thickness meets your 3D printer's minimum nozzle diameter (≥ 0.4 mm)."
        )

    if "bone implant" in last_query or "implant studio" in last_query:
        return (
            "The Bone Implant Studio enables interactive design of orthopaedic implants:\n"
            "- Select anatomical bones such as the Femur, Tibia, or Humerus.\n"
            "- Configure lattice geometry (BCC, Octet, Kelvin), porosity (50–80%), and dimensions.\n"
            "- Position the implant inside the anatomical bone in a 3D viewport.\n"
            "- Export the design configuration.\n"
            "Note: This is a design prototyping tool, not a certified clinical medical device."
        )

    if "compare" in last_query:
        return (
            "You can compare candidates side-by-side using the Comparison Matrix in the Results toolbar. "
            "It displays directional stiffness (Ex, Ey, Ez), yield and buckling strength, governing failure modes, "
            "mass in grams, and exact match error percentage."
        )

    if "material" in last_query or "ti64" in last_query or "titanium" in last_query:
        return (
            "LatticeAI is calibrated for Titanium Ti-6Al-4V (Grade 5 / Grade 23):\n"
            "- Young's Modulus (E): 114 GPa\n"
            "- Yield Strength: 880 MPa\n"
            "- Density: 4.43 g/cm³\n"
            "Ti-6Al-4V is widely used in aerospace and medical implants due to its biocompatibility and high specific strength."
        )

    return (
        "I am the LatticeAI Assistant. You can ask me about lattice structures, inverse design generation, "
        "material property prediction (stiffness and strength for Ti-6Al-4V), prediction error metrics, "
        "how Dig Deeper refines results, or how to use the Bone Implant Studio.\n\n"
        "(To enable full generative LLM answers, configure AI_API_KEY in your .env file)."
    )


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/status", response_model=AgentStatusResponse)
async def get_agent_status() -> AgentStatusResponse:
    """Check AI agent configuration status."""
    api_key = os.environ.get("AI_API_KEY")
    provider = os.environ.get("AI_PROVIDER", "gemini").lower()
    default_model = "gemini-1.5-flash" if provider == "gemini" else ("gpt-4o-mini" if provider == "openai" else "claude-3-haiku-20240307")
    model = os.environ.get("AI_MODEL", default_model)

    is_configured = bool(api_key and len(api_key.strip()) > 5)

    instructions = (
        "AI Agent is configured and active."
        if is_configured
        else "To enable live cloud LLM responses, set AI_API_KEY (and optionally AI_PROVIDER=gemini|openai|anthropic, AI_MODEL) in .env. "
             "The assistant will automatically use grounded domain knowledge in the meantime."
    )

    return AgentStatusResponse(
        configured=is_configured,
        provider=provider,
        model=model,
        setup_instructions=instructions,
    )


@router.post("/chat", response_model=ChatResponse)
async def post_agent_chat(payload: ChatRequest) -> ChatResponse:
    """Process user chat message and return assistant reply."""
    api_key = os.environ.get("AI_API_KEY")
    provider = os.environ.get("AI_PROVIDER", "gemini").lower()
    default_model = "gemini-1.5-flash" if provider == "gemini" else ("gpt-4o-mini" if provider == "openai" else "claude-3-haiku-20240307")
    model = os.environ.get("AI_MODEL", default_model)

    if not api_key or len(api_key.strip()) < 5:
        # Graceful grounded fallback
        reply = _knowledge_fallback(payload.messages)
        return ChatResponse(
            reply=reply,
            model=f"{model} (domain-knowledge mode)",
            provider=provider,
        )

    try:
        if provider == "gemini":
            reply = _call_gemini_api(api_key, model, payload.messages)
        elif provider == "openai":
            reply = _call_openai_api(api_key, model, payload.messages)
        elif provider == "anthropic":
            reply = _call_anthropic_api(api_key, model, payload.messages)
        else:
            reply = _knowledge_fallback(payload.messages)

        return ChatResponse(reply=reply, model=model, provider=provider)

    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        logger.warning(f"LLM API HTTPError {e.code}: {err_body}")
        # Graceful fallback with informative notice
        fallback = _knowledge_fallback(payload.messages)
        return ChatResponse(
            reply=f"{fallback}\n\n*(Note: LLM provider returned HTTP {e.code}. Using built-in engineering knowledge engine.)*",
            model=model,
            provider=provider,
        )
    except Exception as e:
        logger.warning(f"LLM API call failed: {e!s}")
        fallback = _knowledge_fallback(payload.messages)
        return ChatResponse(
            reply=f"{fallback}\n\n*(Note: LLM provider call failed: {e!s}. Fallback active.)*",
            model=model,
            provider=provider,
        )
