"""Logica de search.

Acum intoarce o LISTA de rezultate (ca sa alegem care e cel bun, ex. cand
cauti "Fast & Furious" apar toate filmele din serie). Cand alegi unul, cerem
detaliile complete pentru cardul editabil.
"""

from backend import tmdb


def find_many(api_key, query):
    """Lista de rezultate pentru un termen de cautare."""
    results = tmdb.search_many(api_key, query)
    return {"found": bool(results), "results": results}


def pick(api_key, tmdb_id, media_type):
    """Detaliile complete pentru rezultatul ales (cardul editabil)."""
    result = tmdb.details(api_key, tmdb_id, media_type)
    result["found"] = True
    result["where_to_watch"] = ""
    result["status"] = "Watched"
    result["rating"] = 0
    return result
