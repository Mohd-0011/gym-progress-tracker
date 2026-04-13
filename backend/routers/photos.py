import os
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ..database import get_db
from ..models import ProgressPhoto
from ..schemas import PhotoOut

router = APIRouter(prefix="/photos", tags=["photos"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")


def photo_url(path: str) -> str:
    return path


@router.get("")
async def list_photos(page: int = 1, per_page: int = 20, db: AsyncSession = Depends(get_db)):
    from sqlalchemy import func
    offset = (page - 1) * per_page
    q = select(ProgressPhoto).order_by(ProgressPhoto.taken_at.desc()).offset(offset).limit(per_page)
    count_q = select(func.count()).select_from(ProgressPhoto)
    rows = (await db.execute(q)).scalars().all()
    total = (await db.execute(count_q)).scalar_one()
    return {"items": [PhotoOut.model_validate(r) for r in rows], "total": total, "page": page, "per_page": per_page}


@router.post("", response_model=PhotoOut, status_code=201)
async def upload_photo(
    file: UploadFile = File(...),
    pose_tag: str = Form("front"),
    weight_kg: float | None = Form(None),
    notes: str | None = Form(None),
    db: AsyncSession = Depends(get_db),
):
    from PIL import Image
    import io

    now = datetime.utcnow()
    year_month = now.strftime("%Y/%m")
    subdir = os.path.join(UPLOAD_DIR, year_month)
    os.makedirs(subdir, exist_ok=True)

    # Save original
    contents = await file.read()
    filename = f"{int(now.timestamp())}_{file.filename}"
    filepath = os.path.join(subdir, filename)
    with open(filepath, "wb") as f:
        f.write(contents)

    # Generate thumbnail
    thumb_filename = f"thumb_{filename}"
    thumb_path = os.path.join(subdir, thumb_filename)
    try:
        img = Image.open(io.BytesIO(contents))
        img.thumbnail((400, 533))
        img.save(thumb_path)
        thumb_rel = os.path.join(year_month, thumb_filename)
    except Exception:
        thumb_rel = None

    rel_path = os.path.join(year_month, filename)
    photo = ProgressPhoto(
        file_path=rel_path,
        thumbnail_path=thumb_rel,
        pose_tag=pose_tag,
        weight_kg=weight_kg,
        notes=notes,
    )
    db.add(photo)
    await db.commit()
    await db.refresh(photo)
    return photo


@router.get("/compare")
async def compare_photos(id1: int, id2: int, db: AsyncSession = Depends(get_db)):
    p1 = await db.get(ProgressPhoto, id1)
    p2 = await db.get(ProgressPhoto, id2)
    if not p1 or not p2:
        raise HTTPException(404, "Photo not found")
    return {"photo1": p1, "photo2": p2}


@router.get("/{photo_id}", response_model=PhotoOut)
async def get_photo(photo_id: int, db: AsyncSession = Depends(get_db)):
    p = await db.get(ProgressPhoto, photo_id)
    if not p:
        raise HTTPException(404, "Photo not found")
    return p


@router.delete("/{photo_id}", status_code=204)
async def delete_photo(photo_id: int, db: AsyncSession = Depends(get_db)):
    p = await db.get(ProgressPhoto, photo_id)
    if not p:
        raise HTTPException(404, "Photo not found")
    # Delete files
    for path in [p.file_path, p.thumbnail_path]:
        if path:
            full = os.path.join(UPLOAD_DIR, path)
            if os.path.exists(full):
                os.remove(full)
    await db.delete(p)
    await db.commit()
