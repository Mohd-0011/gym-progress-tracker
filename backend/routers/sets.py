from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ..database import get_db
from ..models import WorkoutSet, PersonalRecord
from ..schemas import SetCreate, SetUpdate, SetOut
from .workouts import epley_1rm

router = APIRouter(tags=["sets"])


@router.get("/sessions/{session_id}/sets", response_model=list[SetOut])
async def list_sets(session_id: int, db: AsyncSession = Depends(get_db)):
    q = select(WorkoutSet).where(WorkoutSet.session_id == session_id).order_by(WorkoutSet.logged_at)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/sessions/{session_id}/sets", response_model=SetOut, status_code=201)
async def create_set(session_id: int, data: SetCreate, db: AsyncSession = Depends(get_db)):
    s = WorkoutSet(session_id=session_id, **data.model_dump())
    db.add(s)
    await db.flush()

    # Check for PR
    if data.reps_actual and data.weight_kg:
        est_1rm = epley_1rm(data.weight_kg, data.reps_actual)
        q = select(PersonalRecord).where(
            PersonalRecord.exercise_id == data.exercise_id,
            PersonalRecord.record_type == "1rm"
        ).order_by(PersonalRecord.value.desc()).limit(1)
        existing = (await db.execute(q)).scalar_one_or_none()
        if not existing or est_1rm > existing.value:
            pr = PersonalRecord(
                exercise_id=data.exercise_id,
                set_id=s.id,
                record_type="1rm",
                value=est_1rm,
            )
            db.add(pr)

    await db.commit()
    await db.refresh(s)
    return s


@router.patch("/sets/{set_id}", response_model=SetOut)
async def update_set(set_id: int, data: SetUpdate, db: AsyncSession = Depends(get_db)):
    s = await db.get(WorkoutSet, set_id)
    if not s:
        raise HTTPException(404, "Set not found")
    for k, v in data.model_dump(exclude_none=True).items():
        setattr(s, k, v)
    await db.commit()
    await db.refresh(s)
    return s


@router.delete("/sets/{set_id}", status_code=204)
async def delete_set(set_id: int, db: AsyncSession = Depends(get_db)):
    s = await db.get(WorkoutSet, set_id)
    if not s:
        raise HTTPException(404, "Set not found")
    await db.delete(s)
    await db.commit()
