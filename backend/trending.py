"""Trending: ce e popular global saptamana asta (via TMDB).

Marcam titlurile pe care le ai deja in biblioteca, ca butonul sa arate corect.
"""

from backend import tmdb, database

MAX = 50


def build(api_key):
    items = tmdb.trending(api_key, MAX)
    have = database.watched_keys()
    for i in items:
        i["in_library"] = (i["tmdb_id"], i["media_type"]) in have
    return items[:MAX]
