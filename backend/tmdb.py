"""Comunicarea cu TMDB (The Movie Database).

Singura parte a aplicatiei care are nevoie de internet. Datele personale
(istoricul) raman local in SQLite; aici doar cautam titluri si detalii.
"""

import requests

BASE = "https://api.themoviedb.org/3"
IMG = "https://image.tmdb.org/t/p/w500"

# timeout scurt ca UI-ul sa nu para inghetat daca netul e prost
TIMEOUT = 8


class TmdbError(Exception):
    pass


class TmdbOffline(TmdbError):
    """Ridicata cand nu exista conexiune la internet (spre deosebire de o eroare TMDB)."""
    pass


def _get(api_key, path, **params):
    params["api_key"] = api_key
    try:
        r = requests.get(f"{BASE}{path}", params=params, timeout=TIMEOUT)
    except (requests.ConnectionError, requests.Timeout):
        # net picat / DNS / timeout -> il tratam separat ca "offline"
        raise TmdbOffline("Fara conexiune la internet.")
    except requests.RequestException as e:
        raise TmdbError(f"Nu am putut contacta TMDB: {e}")
    if r.status_code == 401:
        raise TmdbError("Cheia TMDB nu e valida. Verifica config.py / tmdb_key.txt.")
    if not r.ok:
        raise TmdbError(f"TMDB a raspuns cu eroare {r.status_code}.")
    return r.json()


def _poster(path):
    return f"{IMG}{path}" if path else ""


def _year(item, media_type):
    date = item.get("release_date") if media_type == "movie" else item.get("first_air_date")
    return (date or "")[:4]


def _title(item, media_type):
    return item.get("title") if media_type == "movie" else item.get("name")


def search(api_key, query):
    """Cauta un titlu si intoarce primul rezultat film/serial, cu detalii complete."""
    query = (query or "").strip()
    if not query:
        return None

    data = _get(api_key, "/search/multi", query=query, include_adult="false")
    results = [
        r for r in data.get("results", [])
        if r.get("media_type") in ("movie", "tv")
    ]
    if not results:
        return None

    top = results[0]
    return details(api_key, top["id"], top["media_type"])


def search_many(api_key, query, limit=8):
    """Intoarce o LISTA de rezultate (usoare) ca sa poata alege userul.
    Fiecare are doar ce trebuie pentru un rand: titlu, tip, an, poster."""
    query = (query or "").strip()
    if not query:
        return []

    data = _get(api_key, "/search/multi", query=query, include_adult="false")
    out = []
    for r in data.get("results", []):
        mt = r.get("media_type")
        if mt not in ("movie", "tv"):
            continue
        out.append({
            "tmdb_id": r["id"],
            "media_type": mt,
            "title": _title(r, mt),
            "year": _year(r, mt),
            "poster": _poster(r.get("poster_path")),
        })
        if len(out) >= limit:
            break
    return out


def details(api_key, tmdb_id, media_type):
    """Detalii complete pentru un titlu: gen, an, poster, descriere."""
    item = _get(api_key, f"/{media_type}/{tmdb_id}")
    return {
        "tmdb_id": item["id"],
        "media_type": media_type,
        "title": _title(item, media_type),
        "year": _year(item, media_type),
        "genres": [g["name"] for g in item.get("genres", [])],
        "overview": item.get("overview", ""),
        "poster": _poster(item.get("poster_path")),
    }


def recommendations(api_key, tmdb_id, media_type):
    """Titluri similare pentru un titlu dat (calculate deja de TMDB)."""
    data = _get(api_key, f"/{media_type}/{tmdb_id}/recommendations")
    out = []
    for r in data.get("results", []):
        mt = r.get("media_type") or media_type
        if mt not in ("movie", "tv"):
            continue
        out.append({
            "tmdb_id": r["id"],
            "media_type": mt,
            "title": _title(r, mt),
            "year": _year(r, mt),
            "poster": _poster(r.get("poster_path")),
            "genre_ids": r.get("genre_ids", []),
        })
    return out


def trending(api_key, limit=20):
    """Ce e popular global saptamana asta. TMDB da 20/pagina, deci luam
    mai multe pagini pana ajungem la 'limit'."""
    out = []
    page = 1
    while len(out) < limit and page <= 5:      # max 5 pagini (~100), ca sa nu abuzam
        data = _get(api_key, "/trending/all/week", page=page)
        for r in data.get("results", []):
            mt = r.get("media_type")
            if mt not in ("movie", "tv"):
                continue
            out.append({
                "tmdb_id": r["id"],
                "media_type": mt,
                "title": _title(r, mt),
                "year": _year(r, mt),
                "poster": _poster(r.get("poster_path")),
            })
        if page >= data.get("total_pages", 1):
            break
        page += 1
    return out[:limit]

def _full_date(item, media_type):
    return (item.get("release_date") if media_type == "movie"
            else item.get("first_air_date")) or ""


def new_releases(api_key, limit=12):
    """Ce a aparut recent (filme in cinema + seriale on air). TMDB da 20/pagina,
    deci luam mai multe pagini din fiecare sursa pana strangem destule."""
    out = []
    for path, mt in (("/movie/now_playing", "movie"), ("/tv/on_the_air", "tv")):
        page = 1
        while page <= 5:                          # plafon de siguranta
            data = _get(api_key, path, page=page)
            for r in data.get("results", []):
                out.append({
                    "tmdb_id": r["id"],
                    "media_type": mt,
                    "title": _title(r, mt),
                    "year": _year(r, mt),
                    "release": _full_date(r, mt),
                    "poster": _poster(r.get("poster_path")),
                })
            if page >= data.get("total_pages", 1) or len(out) >= limit * 2:
                break
            page += 1
    # cele mai recente primele
    out.sort(key=lambda x: x["release"], reverse=True)
    return out[:limit]
