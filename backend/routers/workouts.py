from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from ..database import get_db
from ..models import WorkoutSession, WorkoutSet, PersonalRecord, Exercise
from ..schemas import (SessionCreate, SessionUpdate, SessionOut, SessionWithSets,
                        StrengthDataPoint, VolumeDataPoint, PROut)
from ..services.plateau_detector import detect_plateau, epley_1rm

router = APIRouter(tags=["sessions"])


@router.get("/sessions")
async def list_sessions(page: int = 1, per_page: int = 20, db: AsyncSession = Depends(get_db)):
    offset = (page - 1) * per_page
    q = select(WorkoutSession).order_by(WorkoutSession.started_at.desc()).offset(offset).limit(per_page)
    count_q = select(func.count()).select_from(WorkoutSession)
    rows = (await db.execute(q)).scalars().all()
    total = (await db.execute(count_q)).scalar_one()
    return {"items": [SessionOut.model_validate(r) for r in rows], "total": total, "page": page, "per_page": per_page}


@router.post("/sessions", response_model=SessionOut, status_code=201)
async def create_session(data: SessionCreate, db: AsyncSession = Depends(get_db)):
    s = WorkoutSession(notes=data.notes)
    db.add(s)
    await db.commit()
    await db.refresh(s)
    return s


@router.get("/sessions/{session_id}", response_model=SessionWithSets)
async def get_session(session_id: int, db: AsyncSession = Depends(get_db)):
    s = await db.get(WorkoutSession, session_id)
    if not s:
        raise HTTPException(404, "Session not found")
    sets_q = select(WorkoutSet).where(WorkoutSet.session_id == session_id).order_by(WorkoutSet.logged_at)
    s.sets = list((await db.execute(sets_q)).scalars().all())
    return s


@router.patch("/sessions/{session_id}", response_model=SessionOut)
async def update_session(session_id: int, data: SessionUpdate, db: AsyncSession = Depends(get_db)):
    s = await db.get(WorkoutSession, session_id)
    if not s:
        raise HTTPException(404, "Session not found")
    for k, v in data.model_dump(exclude_none=True).items():
        setattr(s, k, v)
    await db.commit()
    await db.refresh(s)
    return s


@router.delete("/sessions/{session_id}", status_code=204)
async def delete_session(session_id: int, db: AsyncSession = Depends(get_db)):
    s = await db.get(WorkoutSession, session_id)
    if not s:
        raise HTTPException(404, "Session not found")
    await db.delete(s)
    await db.commit()


@router.get("/sessions/{session_id}/volume")
async def get_session_volume(session_id: int, db: AsyncSession = Depends(get_db)):
    q = select(func.sum(WorkoutSet.weight_kg * WorkoutSet.reps_actual)).where(
        WorkoutSet.session_id == session_id,
        WorkoutSet.reps_actual.isnot(None),
    )
    total = (await db.execute(q)).scalar_one_or_none() or 0.0
    return {"total_volume_kg": total}


# ── Analytics ────────────────────────────────────────────────────────────────

@router.get("/analytics/strength-curve", response_model=list[StrengthDataPoint])
async def strength_curve(exercise_id: int, days: int = 90, db: AsyncSession = Depends(get_db)):
    cutoff = datetime.utcnow() - timedelta(days=days)
    q = select(WorkoutSet).where(
        WorkoutSet.exercise_id == exercise_id,
        WorkoutSet.logged_at >= cutoff,
        WorkoutSet.reps_actual.isnot(None),
    ).order_by(WorkoutSet.logged_at)
    rows = (await db.execute(q)).scalars().all()
    return [
        StrengthDataPoint(
            date=s.logged_at.strftime("%Y-%m-%d"),
            estimated_1rm=round(epley_1rm(s.weight_kg, s.reps_actual or 1), 1),
            weight=s.weight_kg,
            reps=s.reps_actual or 0,
        )
        for s in rows
    ]


@router.get("/analytics/volume", response_model=list[VolumeDataPoint])
async def weekly_volume(weeks: int = 12, db: AsyncSession = Depends(get_db)):
    cutoff = datetime.utcnow() - timedelta(weeks=weeks)
    q = select(WorkoutSet).where(
        WorkoutSet.logged_at >= cutoff,
        WorkoutSet.reps_actual.isnot(None),
    ).order_by(WorkoutSet.logged_at)
    rows = (await db.execute(q)).scalars().all()

    from collections import defaultdict
    weeks_map: dict[str, dict] = defaultdict(lambda: {"volume": 0.0, "sessions": set()})
    for s in rows:
        iso = s.logged_at.strftime("%Y-W%W")
        weeks_map[iso]["volume"] += s.weight_kg * (s.reps_actual or 0)
        weeks_map[iso]["sessions"].add(s.session_id)

    return [
        VolumeDataPoint(week=w, total_volume_kg=round(v["volume"], 1), session_count=len(v["sessions"]))
        for w, v in sorted(weeks_map.items())
    ]


@router.get("/analytics/plateau-check")
async def plateau_check(exercise_id: int, db: AsyncSession = Depends(get_db)):
    q = select(WorkoutSet).where(WorkoutSet.exercise_id == exercise_id).order_by(WorkoutSet.logged_at)
    rows = (await db.execute(q)).scalars().all()
    history = [{"weight_kg": s.weight_kg, "reps_actual": s.reps_actual, "logged_at": s.logged_at} for s in rows]
    return detect_plateau(history)


@router.get("/analytics/prs", response_model=list[dict])
async def get_prs(db: AsyncSession = Depends(get_db)):
    q = select(PersonalRecord).order_by(PersonalRecord.achieved_at.desc()).limit(50)
    rows = (await db.execute(q)).scalars().all()
    result = []
    for pr in rows:
        ex = await db.get(Exercise, pr.exercise_id)
        result.append({
            "id": pr.id,
            "exercise_id": pr.exercise_id,
            "set_id": pr.set_id,
            "record_type": pr.record_type,
            "value": pr.value,
            "achieved_at": pr.achieved_at.isoformat(),
            "exercise": {"id": ex.id, "name": ex.name, "category": ex.category} if ex else None,
        })
    return result


@router.get("/analytics/prs/{exercise_id}", response_model=list[dict])
async def get_prs_by_exercise(exercise_id: int, db: AsyncSession = Depends(get_db)):
    q = select(PersonalRecord).where(PersonalRecord.exercise_id == exercise_id).order_by(PersonalRecord.achieved_at.desc())
    rows = (await db.execute(q)).scalars().all()
    return [{"id": pr.id, "exercise_id": pr.exercise_id, "record_type": pr.record_type,
              "value": pr.value, "achieved_at": pr.achieved_at.isoformat()} for pr in rows]
