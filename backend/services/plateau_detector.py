from ..schemas import PlateauStatus


def epley_1rm(weight: float, reps: int) -> float:
    if reps == 1:
        return weight
    if reps > 15:
        return weight  # formula unreliable at high reps
    return weight * (1 + reps / 30)


def detect_plateau(set_history: list[dict]) -> PlateauStatus:
    """
    set_history: list of dicts with keys: weight_kg, reps_actual, logged_at
    Returns plateau status.
    """
    # Group by session date and compute best estimated 1RM per session
    from collections import defaultdict
    sessions: dict[str, float] = defaultdict(float)
    for s in set_history:
        if not s.get("reps_actual") or not s.get("weight_kg"):
            continue
        date_key = str(s["logged_at"])[:10]
        est = epley_1rm(s["weight_kg"], s["reps_actual"])
        sessions[date_key] = max(sessions[date_key], est)

    if not sessions:
        return PlateauStatus(
            status="progressing",
            sessions_analyzed=0,
            best_1rm=0,
            current_1rm=0,
            percent_change=0,
        )

    sorted_dates = sorted(sessions.keys())
    best_1rm = max(sessions.values())
    current_1rm = sessions[sorted_dates[-1]]

    # Rolling average over last 6 sessions
    recent = [sessions[d] for d in sorted_dates[-6:]]
    n = len(recent)

    if n < 3:
        return PlateauStatus(
            status="progressing",
            sessions_analyzed=n,
            best_1rm=best_1rm,
            current_1rm=current_1rm,
            percent_change=((current_1rm - best_1rm) / best_1rm * 100) if best_1rm else 0,
        )

    mean_recent = sum(recent) / n
    range_pct = (max(recent) - min(recent)) / max(mean_recent, 1) * 100
    pct_change = (current_1rm - best_1rm) / max(best_1rm, 1) * 100

    if current_1rm < best_1rm * 0.95:
        return PlateauStatus(
            status="regression",
            sessions_analyzed=n,
            best_1rm=best_1rm,
            current_1rm=current_1rm,
            percent_change=pct_change,
            suggestion="Consider a deload week — reduce volume 40% for one week",
        )
    elif range_pct < 2.5:
        return PlateauStatus(
            status="plateau",
            sessions_analyzed=n,
            best_1rm=best_1rm,
            current_1rm=current_1rm,
            percent_change=pct_change,
            suggestion="Try adding 1 set or reducing rest time to 90s to break the plateau",
        )
    else:
        return PlateauStatus(
            status="progressing",
            sessions_analyzed=n,
            best_1rm=best_1rm,
            current_1rm=current_1rm,
            percent_change=pct_change,
        )
