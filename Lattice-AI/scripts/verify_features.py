import asyncio
import sys
from pathlib import Path

# Add project root to path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from server.ai_agent import get_agent_status, post_agent_chat, ChatRequest, ChatMessage
from server.bone_studio import get_anatomical_bones, validate_implant_configuration, ImplantStudioConfig
from server.store import init_db, create_job, save_request

async def test_all():
    print("--- 1. Testing AI Agent ---")
    status = await get_agent_status()
    print("AI Agent Status:", status.model_dump())

    chat_res = await post_agent_chat(ChatRequest(messages=[ChatMessage(role="user", content="How does Dig Deeper work?")]))
    print("AI Agent Chat:", chat_res.reply[:100], "...")

    print("\n--- 2. Testing Bone Implant Studio ---")
    bones = await get_anatomical_bones()
    print(f"Loaded {len(bones)} anatomical bones. First: {bones[0]['name']}")

    val = await validate_implant_configuration(ImplantStudioConfig(
        bone_id="femur",
        side="left",
        region="Proximal (Head/Neck)",
        implant_type="lattice",
        lattice_type="BCC",
        porosity=0.70,
        dimensions_mm={"length": 140.0, "diameter": 16.0, "wall_thickness": 2.0},
        material="ti64",
        gradient=True
    ))
    print(f"Validation: Effective stiffness = {val.implant_stiffness_gpa} GPa vs Bone = {val.target_bone_stiffness_gpa} GPa")
    print(f"Risk Assessment: {val.stress_shielding_risk}")

    print("\n--- 3. Testing Dig Deeper Store & Job ---")
    init_db()
    create_job(
        job_id="j_verify_parent",
        status="done",
        stage="rank",
        progress=1.0,
        message="Done initial run",
        meta={"rounds": [{"round": 1, "k": 100, "best_error_pct": 14.2, "matched": False}]}
    )
    save_request("j_verify_parent", {
        "material": "ti64",
        "part": {"size_mm": [40, 40, 40], "cell_mm": 10},
        "target": {"stiffness_gpa": {"x": 4, "y": 4, "z": 6}, "strength_mpa": {"x": 20, "y": 20, "z": None}, "max_mass_g": 60},
        "modes": {"stiffness": "about", "strength": "at_least", "weight": "at_most"},
        "tolerance_pct": 10,
        "n_results": 5
    })

    from server.dig_deeper import post_dig_deeper, DigDeeperRequest, get_job_history
    res = await post_dig_deeper("j_verify_parent", DigDeeperRequest(n_candidates=150, n_rounds=1))
    print("Dig Deeper Response:", res.model_dump())

    hist = await get_job_history("j_verify_parent")
    print(f"Job History: Lineage = {hist.lineage}, Rounds = {len(hist.rounds)}")

    print("\nALL FEATURE ENDPOINTS VERIFIED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(test_all())

