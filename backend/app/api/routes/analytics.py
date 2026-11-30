"""Aggregate analytics across all players (issue #89).

Powers the (unlisted) secret analytics page: how many anonymous players have
started and completed each level. All counts are of distinct `client_id`s.
"""

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlmodel import Session, select

from app.core.db import get_session
from app.models.level_progress import (
    CompletionAnalytics,
    LevelCompletionStat,
    LevelProgress,
)

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


def _collect_distribution(session: Session, column) -> dict[int, list[int]]:
    """Group a completion column's non-null values per level, ascending.

    Returns {level_id: [values...]} across players who completed the level and
    have a value for `column` (e.g. moves_at_completion / pieces_at_completion),
    so the frontend can bucket them into a histogram.
    """
    rows = session.exec(
        select(LevelProgress.level_id, column)
        .where(LevelProgress.completed == True)  # noqa: E712
        .where(column != None)  # noqa: E711
        .order_by(LevelProgress.level_id, column)
    ).all()
    by_level: dict[int, list[int]] = {}
    for level_id, value in rows:
        by_level.setdefault(level_id, []).append(value)
    return by_level


@router.get("/completions", response_model=CompletionAnalytics)
def completion_analytics(
    session: Session = Depends(get_session),
) -> CompletionAnalytics:
    """Per-level started/completed player counts, plus the total player count.

    A player has "started" a level if any progress row exists for it, and
    "completed" it if that row's `completed` flag is set. Levels with no
    activity are omitted; the frontend fills in zeros for the full level list.
    """
    # Distinct players who have any progress row for each level ("started").
    started_rows = session.exec(
        select(
            LevelProgress.level_id,
            func.count(func.distinct(LevelProgress.client_id)),
        )
        .group_by(LevelProgress.level_id)
        .order_by(LevelProgress.level_id)
    ).all()

    # Distinct players whose row for the level is flagged completed, plus the
    # average moves and pieces it took them to get there (ignoring rows with no
    # move/piece data — AVG skips NULLs).
    completed_rows = session.exec(
        select(
            LevelProgress.level_id,
            func.count(func.distinct(LevelProgress.client_id)),
            func.avg(LevelProgress.moves_at_completion),
            func.avg(LevelProgress.pieces_at_completion),
        )
        .where(LevelProgress.completed == True)  # noqa: E712
        .group_by(LevelProgress.level_id)
    ).all()
    completed_by_level = {
        level_id: (count, avg_moves, avg_pieces)
        for level_id, count, avg_moves, avg_pieces in completed_rows
    }

    # Raw moves- and pieces-at-completion values per level, so the page can draw
    # per-level histograms of solve difficulty (#135) and piece count (#136).
    # One value per completing player; rows missing that datum are skipped.
    move_distribution = _collect_distribution(
        session, LevelProgress.moves_at_completion
    )
    piece_distribution = _collect_distribution(
        session, LevelProgress.pieces_at_completion
    )

    levels = []
    for level_id, started in started_rows:
        count, avg_moves, avg_pieces = completed_by_level.get(
            level_id, (0, None, None)
        )
        levels.append(
            LevelCompletionStat(
                level_id=level_id,
                started_count=started,
                completed_count=count,
                # AVG returns float on SQLite but Decimal on Postgres — cast so
                # rounding and the float response field behave identically.
                avg_moves_to_complete=(
                    round(float(avg_moves), 1) if avg_moves is not None else None
                ),
                move_distribution=move_distribution.get(level_id, []),
                avg_pieces_at_completion=(
                    round(float(avg_pieces), 1)
                    if avg_pieces is not None
                    else None
                ),
                piece_distribution=piece_distribution.get(level_id, []),
            )
        )

    total_players = (
        session.exec(
            select(func.count(func.distinct(LevelProgress.client_id)))
        ).one()
    )

    return CompletionAnalytics(total_players=total_players, levels=levels)
