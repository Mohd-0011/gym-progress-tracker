import json
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .database import init_db, AsyncSessionLocal
from .models import Exercise
from .routers import exercises, workouts, sets, photos


SEED_EXERCISES = [
    ("Barbell Back Squat", "compound", ["quads", "glutes", "hamstrings", "core"]),
    ("Barbell Front Squat", "compound", ["quads", "glutes", "core"]),
    ("Romanian Deadlift", "compound", ["hamstrings", "glutes", "lower back"]),
    ("Conventional Deadlift", "compound", ["hamstrings", "glutes", "back", "traps"]),
    ("Sumo Deadlift", "compound", ["hamstrings", "glutes", "inner thighs"]),
    ("Barbell Bench Press", "compound", ["chest", "triceps", "front delts"]),
    ("Incline Barbell Bench Press", "compound", ["upper chest", "triceps", "front delts"]),
    ("Dumbbell Bench Press", "compound", ["chest", "triceps", "front delts"]),
    ("Overhead Press", "compound", ["delts", "triceps", "upper traps"]),
    ("Barbell Row", "compound", ["lats", "rhomboids", "biceps", "rear delts"]),
    ("Pull-Up", "compound", ["lats", "biceps", "rear delts"]),
    ("Chin-Up", "compound", ["lats", "biceps"]),
    ("Lat Pulldown", "compound", ["lats", "biceps", "rear delts"]),
    ("Cable Row", "compound", ["lats", "rhomboids", "biceps"]),
    ("Dumbbell Row", "compound", ["lats", "rhomboids", "biceps"]),
    ("Leg Press", "compound", ["quads", "glutes", "hamstrings"]),
    ("Hack Squat", "compound", ["quads", "glutes"]),
    ("Bulgarian Split Squat", "compound", ["quads", "glutes", "hamstrings"]),
    ("Lunge", "compound", ["quads", "glutes", "hamstrings"]),
    ("Hip Thrust", "compound", ["glutes", "hamstrings"]),
    ("Good Morning", "compound", ["hamstrings", "lower back", "glutes"]),
    ("Dip", "compound", ["triceps", "chest", "front delts"]),
    ("Close-Grip Bench Press", "compound", ["triceps", "chest"]),
    ("Barbell Curl", "isolation", ["biceps"]),
    ("Dumbbell Curl", "isolation", ["biceps"]),
    ("Hammer Curl", "isolation", ["biceps", "brachialis"]),
    ("Tricep Pushdown", "isolation", ["triceps"]),
    ("Skull Crusher", "isolation", ["triceps"]),
    ("Lateral Raise", "isolation", ["side delts"]),
    ("Face Pull", "isolation", ["rear delts", "rotator cuff"]),
    ("Leg Extension", "isolation", ["quads"]),
    ("Leg Curl", "isolation", ["hamstrings"]),
    ("Calf Raise", "isolation", ["calves"]),
    ("Crunch", "isolation", ["abs"]),
    ("Plank", "isolation", ["core"]),
    ("Ab Wheel Rollout", "isolation", ["core"]),
    ("Cable Fly", "isolation", ["chest"]),
    ("Pec Deck", "isolation", ["chest"]),
    ("Incline Dumbbell Curl", "isolation", ["biceps"]),
    ("Preacher Curl", "isolation", ["biceps"]),
    ("Running", "cardio", ["cardiovascular"]),
    ("Cycling", "cardio", ["cardiovascular", "quads"]),
    ("Rowing Machine", "cardio", ["cardiovascular", "back", "legs"]),
]


async def seed_exercises():
    async with AsyncSessionLocal() as db:
        from sqlalchemy import select
        count = (await db.execute(select(Exercise))).first()
        if count:
            return
        for name, category, muscles in SEED_EXERCISES:
            ex = Exercise(name=name, category=category, muscle_groups=json.dumps(muscles))
            db.add(ex)
        await db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    await seed_exercises()
    yield


app = FastAPI(title="Gym Tracker API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for uploads
uploads_dir = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

# Routers
app.include_router(exercises.router, prefix="/api/v1")
app.include_router(workouts.router, prefix="/api/v1")
app.include_router(sets.router, prefix="/api/v1")
app.include_router(photos.router, prefix="/api/v1")


@app.get("/api/v1/health")
async def health():
    return {"status": "ok"}
