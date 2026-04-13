from datetime import datetime
from sqlalchemy import Integer, String, Float, Boolean, DateTime, ForeignKey, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base


class Exercise(Base):
    __tablename__ = "exercises"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200), unique=True, nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)  # compound|isolation|cardio
    muscle_groups: Mapped[str] = mapped_column(Text, default="[]")  # JSON
    instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    sets: Mapped[list["WorkoutSet"]] = relationship(back_populates="exercise", lazy="select")
    prs: Mapped[list["PersonalRecord"]] = relationship(back_populates="exercise", lazy="select")


class WorkoutSession(Base):
    __tablename__ = "workout_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    started_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    ended_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    total_volume_kg: Mapped[float | None] = mapped_column(Float, nullable=True)

    sets: Mapped[list["WorkoutSet"]] = relationship(back_populates="session", cascade="all, delete-orphan")


class WorkoutSet(Base):
    __tablename__ = "sets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("workout_sessions.id", ondelete="CASCADE"))
    exercise_id: Mapped[int] = mapped_column(ForeignKey("exercises.id"))
    set_number: Mapped[int] = mapped_column(Integer, nullable=False)
    reps_target: Mapped[int | None] = mapped_column(Integer, nullable=True)
    reps_actual: Mapped[int | None] = mapped_column(Integer, nullable=True)
    weight_kg: Mapped[float] = mapped_column(Float, nullable=False)
    rpe: Mapped[float | None] = mapped_column(Float, nullable=True)
    bar_speed_avg: Mapped[float | None] = mapped_column(Float, nullable=True)
    is_warmup: Mapped[bool] = mapped_column(Boolean, default=False)
    is_grinder: Mapped[bool] = mapped_column(Boolean, default=False)
    logged_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    session: Mapped["WorkoutSession"] = relationship(back_populates="sets")
    exercise: Mapped["Exercise"] = relationship(back_populates="sets")


class FormSession(Base):
    __tablename__ = "form_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    workout_session_id: Mapped[int | None] = mapped_column(ForeignKey("workout_sessions.id"), nullable=True)
    exercise_id: Mapped[int] = mapped_column(ForeignKey("exercises.id"))
    recorded_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    duration_sec: Mapped[int | None] = mapped_column(Integer, nullable=True)
    avg_knee_angle: Mapped[float | None] = mapped_column(Float, nullable=True)
    avg_hip_angle: Mapped[float | None] = mapped_column(Float, nullable=True)
    avg_back_angle: Mapped[float | None] = mapped_column(Float, nullable=True)
    rep_count: Mapped[int] = mapped_column(Integer, default=0)
    form_score: Mapped[float] = mapped_column(Float, default=0.0)
    issues_json: Mapped[str] = mapped_column(Text, default="[]")


class ProgressPhoto(Base):
    __tablename__ = "progress_photos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    taken_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    thumbnail_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    pose_tag: Mapped[str] = mapped_column(String(20), default="front")
    weight_kg: Mapped[float | None] = mapped_column(Float, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    body_fat_pct: Mapped[float | None] = mapped_column(Float, nullable=True)


class PersonalRecord(Base):
    __tablename__ = "personal_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    exercise_id: Mapped[int] = mapped_column(ForeignKey("exercises.id"))
    set_id: Mapped[int | None] = mapped_column(ForeignKey("sets.id"), nullable=True)
    record_type: Mapped[str] = mapped_column(String(20))  # 1rm|5rm|volume|reps
    value: Mapped[float] = mapped_column(Float, nullable=False)
    achieved_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    exercise: Mapped["Exercise"] = relationship(back_populates="prs")
