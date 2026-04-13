import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ..database import get_db
from ..models import Exercise
from ..schemas import ExerciseCreate, ExerciseOut

router = APIRouter(prefix="/exercises", tags=["exercises"])


@router.get("", response_model=list[ExerciseOut])
async def list_exercises(category: str | None = None, db: AsyncSession = Depends(get_db)):
    q = select(Exercise)
    if category:
        q = q.where(Exercise.category == category)
    q = q.order_by(Exercise.name)
    result = await db.execute(q)
    rows = result.scalars().all()
    return [ExerciseOut.from_orm_obj(r) for r in rows]


@router.post("", response_model=ExerciseOut, status_code=201)
async def create_exercise(data: ExerciseCreate, db: AsyncSession = Depends(get_db)):
    ex = Exercise(
        name=data.name,
        category=data.category,
        muscle_groups=json.dumps(data.muscle_groups),
        instructions=data.instructions,
    )
    db.add(ex)
    await db.commit()
    await db.refresh(ex)
    return ExerciseOut.from_orm_obj(ex)


@router.get("/{exercise_id}", response_model=ExerciseOut)
async def get_exercise(exercise_id: int, db: AsyncSession = Depends(get_db)):
    ex = await db.get(Exercise, exercise_id)
    if not ex:
        raise HTTPException(404, "Exercise not found")
    return ExerciseOut.from_orm_obj(ex)


@router.put("/{exercise_id}", response_model=ExerciseOut)
async def update_exercise(exercise_id: int, data: ExerciseCreate, db: AsyncSession = Depends(get_db)):
    ex = await db.get(Exercise, exercise_id)
    if not ex:
        raise HTTPException(404, "Exercise not found")
    ex.name = data.name
    ex.category = data.category
    ex.muscle_groups = json.dumps(data.muscle_groups)
    ex.instructions = data.instructions
    await db.commit()
    await db.refresh(ex)
    return ExerciseOut.from_orm_obj(ex)


@router.delete("/{exercise_id}", status_code=204)
async def delete_exercise(exercise_id: int, db: AsyncSession = Depends(get_db)):
    ex = await db.get(Exercise, exercise_id)
    if not ex:
        raise HTTPException(404, "Exercise not found")
    await db.delete(ex)
    await db.commit()
