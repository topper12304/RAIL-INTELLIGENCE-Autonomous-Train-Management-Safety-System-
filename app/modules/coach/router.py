from fastapi import APIRouter
import sys
import os

# Core logic import
from app.modules.coach.core import CoachDLL

# Task 9: Database import fix
try:
    from app.database import log_fault
except ImportError:
    # Agar direct import na ho, toh path add karein
    sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    from database import log_fault

from .models import CoachInput, CoachFaultResponse

router = APIRouter()

@router.post("/fault-location", response_model=CoachFaultResponse)
def get_fault(req: CoachInput):
    train = CoachDLL()
    for i, cid in enumerate(req.coach_ids):
        is_faulty = (i == req.faulty_index)
        train.append(cid, is_faulty)

    result = train.locate_fault_dfs()

    if result:
        try:
            log_fault(result["coach_id"], result["position"])
        except Exception as e:
            print(f"DB Error: {e}")

    return CoachFaultResponse(
        coach_ids=req.coach_ids,
        faulty_index=req.faulty_index,
    )
