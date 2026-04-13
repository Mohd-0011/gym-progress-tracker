from datetime import datetime
from typing import Optional
from pydantic import BaseModel
import json


class ExerciseBase(BaseModel):
    name: str
    category: str
    muscle_groups: list[str] = []
    instructions: Optional[str] = None


class ExerciseCreate(ExerciseBase):
    pass


class ExerciseOut(ExerciseBase):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_obj(cls, obj):
        data = {
            "id": obj.id,
            "name": obj.name,
            "category": obj.category,
            "muscle_groups": json.loads(obj.muscle_groups) if obj.muscle_groups else [],
            "instructions": obj.instructions,
            "created_at": obj.created_at,
        }
        return cls(**data)


class SetBase(BaseModel):
    exercise_id: int
    set_number: int
    reps_target: Optional[int] = None
    reps_actual: Optional[int] = None
    weight_kg: float
    rpe: Optional[float] = None
    bar_speed_avg: Optional[float] = None
    is_warmup: bool = False
    is_grinder: bool = False
    notes: Optional[str] = None


class SetCreate(SetBase):
    pass


class SetUpdate(BaseModel):
    reps_actual: Optional[int] = None
    weight_kg: Optional[float] = None
    rpe: Optional[float] = None
    is_warmup: Optional[bool] = None
    is_grinder: Optional[bool] = None
    notes: Optional[str] = None


class SetOut(SetBase):
    id: int
    session_id: int
    logged_at: datetime

    model_config = {"from_attributes": True}


class SessionCreate(BaseModel):
    notes: Optional[str] = None


class SessionUpdate(BaseModel):
    ended_at: Optional[datetime] = None
    notes: Optional[str] = None
    total_volume_kg: Optional[float] = None


class SessionOut(BaseModel):
    id: int
    started_at: datetime
    ended_at: Optional[datetime] = None
    notes: Optional[str] = None
    total_volume_kg: Optional[float] = None

    model_config = {"from_attributes": True}


class SessionWithSets(SessionOut):
    sets: list[SetOut] = []


class PhotoOut(BaseModel):
    id: int
    taken_at: datetime
    file_path: str
    thumbnail_path: Optional[str] = None
    pose_tag: str
    weight_kg: Optional[float] = None
    notes: Optional[str] = None
    body_fat_pct: Optional[float] = None

    model_config = {"from_attributes": True}


class PROut(BaseModel):
    id: int
    exercise_id: int
    set_id: Optional[int] = None
    record_type: str
    value: float
    achieved_at: datetime
    exercise: Optional[ExerciseOut] = None

    model_config = {"from_attributes": True}


class StrengthDataPoint(BaseModel):
    date: str
    estimated_1rm: float
    weight: float
    reps: int


class VolumeDataPoint(BaseModel):
    week: str
    total_volume_kg: float
    session_count: int


class PlateauStatus(BaseModel):
    status: str
    sessions_analyzed: int
    best_1rm: float
    current_1rm: float
    percent_change: float
    suggestion: Optional[str] = None


class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    per_page: int
