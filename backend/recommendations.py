"""Recomandari fara antrenament, rapide.

Ideea: pentru fiecare titlu din istoricul tau intrebam TMDB ce e similar,
adunam candidatii, ii punctam dupa cat de des apar (si dupa cat de mult iti
place genul lor), scoatem ce-ai vazut deja, si intoarcem topul.

E "content-based" simplu si instant. Cand vrei ML adevarat, aici bagam
scikit-learn (TF-IDF pe genuri+overview + cosine similarity), tot local.
"""

from collections import defaultdict

from backend import tmdb, database

# cate titluri recente din istoric folosim ca "seminte" (limitam apelurile
# la TMDB ca sa ramana responsive)
MAX_SEEDS = 8
MAX_RESULTS = 12


def build(api_key):
    history = database.all_items()
    if not history:
        return {"ready": False, "reason": "empty", "items": []}

    seeds = [h for h in history if h.get("tmdb_id")][:MAX_SEEDS]
    if not seeds:
        return {"ready": False, "reason": "no_tmdb_ids", "items": []}

    # ce genuri iti plac cel mai des -> pondere
    genre_weight = defaultdict(int)
    for h in history:
        for g in h.get("genres", []):
            genre_weight[g] += 1

    already = database.watched_keys()

    candidates = {}   # cheie -> {info, score, reasons}
    for seed in seeds:
        try:
            recs = tmdb.recommendations(api_key, seed["tmdb_id"], seed["media_type"])
        except tmdb.TmdbError:
            continue

        for r in recs[:12]:
            key = (r["tmdb_id"], r["media_type"])
            if key in already:
                continue
            if key not in candidates:
                candidates[key] = {
                    "tmdb_id": r["tmdb_id"],
                    "media_type": r["media_type"],
                    "title": r["title"],
                    "year": r["year"],
                    "poster": r["poster"],
                    "score": 0.0,
                    "reasons": [],
                }
            c = candidates[key]
            c["score"] += 1.0
            if seed["title"] not in c["reasons"]:
                c["reasons"].append(seed["title"])

    ranked = sorted(candidates.values(), key=lambda c: c["score"], reverse=True)
    top = ranked[:MAX_RESULTS]

    # completam genurile (numele) pentru afisare, doar pentru cele afisate
    for c in top:
        c["because"] = _because(c["reasons"])
        # genurile le luam la nevoie din detalii (o singura data per card)
        try:
            det = tmdb.details(api_key, c["tmdb_id"], c["media_type"])
            c["genres"] = det["genres"][:3]
        except tmdb.TmdbError:
            c["genres"] = []
        c.pop("reasons", None)
        c.pop("score", None)

    return {"ready": True, "items": top}


def _because(reasons):
    if not reasons:
        return ""
    if len(reasons) == 1:
        return f"Because you watched {reasons[0]}."
    return f"Because you watched {reasons[0]} and {reasons[1]}."
