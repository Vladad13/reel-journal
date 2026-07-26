"""Statistici din istoricul tau. Totul e calculat local, fara internet."""

from collections import Counter
from datetime import datetime

from backend import database


def compute():
    items = database.all_items()
    watched = [i for i in items if i.get("status") == "Watched"]
    watchlist = [i for i in items if i.get("status") == "Watchlist"]

    movies = sum(1 for i in watched if i["media_type"] == "movie")
    series = sum(1 for i in watched if i["media_type"] == "tv")

    # rating mediu doar peste titlurile carora le-ai dat efectiv o nota (>0)
    rated = [i["rating"] for i in watched if i["rating"]]
    avg_rating = round(sum(rated) / len(rated), 1) if rated else 0

    # top genuri (din tot ce ai vazut)
    genre_counter = Counter()
    for i in watched:
        for g in i.get("genres", []):
            genre_counter[g] += 1
    top_genres = [{"genre": g, "count": c} for g, c in genre_counter.most_common(10)]

    return {
        "total_watched": len(watched),
        "movies": movies,
        "series": series,
        "watchlist": len(watchlist),
        "avg_rating": avg_rating,
        "rated_count": len(rated),
        "top_genres": top_genres,
        "timeline": _timeline(watched),   # <-- Dashboard: cate pe saptamana/luna/an
    }


# ------------------- Dashboard: activitate in timp -------------------

def _parse(items):
    """Scoate datele (date_added) valide ca obiecte datetime."""
    out = []
    for i in items:
        try:
            out.append(datetime.strptime(i.get("date_added", ""), "%Y-%m-%d"))
        except (ValueError, TypeError):
            pass
    return out


def _timeline(watched):
    dates = _parse(watched)
    return {
        "week":  _by_week(dates, 8),     # ultimele 8 saptamani
        "month": _by_month(dates, 12),   # ultimele 12 luni
        "year":  _by_year(dates),        # toti anii cu activitate
    }


def _by_month(dates, n):
    now = datetime.now()
    # construim ultimele n luni (cheie "YYYY-MM"), toate, inclusiv cele goale
    buckets = []
    y, m = now.year, now.month
    for _ in range(n):
        buckets.append((y, m))
        m -= 1
        if m == 0:
            m = 12; y -= 1
    buckets.reverse()

    counts = Counter((d.year, d.month) for d in dates)
    names = ["Ian", "Feb", "Mar", "Apr", "Mai", "Iun", "Iul", "Aug", "Sep", "Oct", "Noi", "Dec"]
    return [{"label": names[m - 1], "count": counts.get((y, m), 0)} for (y, m) in buckets]


def _by_week(dates, n):
    now = datetime.now()
    def key(d):
        iso = d.isocalendar()
        return (iso[0], iso[1])

    cur = now.isocalendar()
    buckets = []
    y, w = cur[0], cur[1]
    for _ in range(n):
        buckets.append((y, w))
        w -= 1
        if w == 0:
            y -= 1
            w = datetime(y, 12, 28).isocalendar()[1]  # ultima saptamana a anului precedent
    buckets.reverse()

    counts = Counter(key(d) for d in dates)
    return [{"label": f"S{w}", "count": counts.get((y, w), 0)} for (y, w) in buckets]


def _by_year(dates):
    if not dates:
        return []
    counts = Counter(d.year for d in dates)
    years = sorted(counts)
    return [{"label": str(y), "count": counts[y]} for y in years]