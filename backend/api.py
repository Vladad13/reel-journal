"""Puntea dintre JavaScript (frontend) si Python (backend).

Fiecare metoda publica de aici e apelabila din JS prin:
    window.pywebview.api.nume_metoda(argumente)

pywebview ruleaza aceste apeluri pe thread-uri separate, deci fereastra nu
ingheata cat timp cautam pe TMDB.
"""

import os

from backend import (database, search, history, recommendations,
                     statistics, settings, trending, tmdb)
import config


class Api:
    def __init__(self):
        database.init()

    #config / stare
    def get_api_key(self):
        """Cauta cheia mai intai in tmdb_key.txt (langa .exe), apoi in config.py."""
        key_file = os.path.join(database.base_dir(), "tmdb_key.txt")
        if os.path.exists(key_file):
            with open(key_file, "r", encoding="utf-8") as f:
                k = f.read().strip()
                if k:
                    return k
        return getattr(config, "TMDB_API_KEY", "").strip()

    def has_key(self):
        key = self.get_api_key()
        return bool(key) and key != "PASTE_YOUR_TMDB_KEY_HERE"

    #search
    def search_title(self, query):
        if not self.has_key():
            return {"found": False, "error": "no_key"}
        try:
            return search.find_many(self.get_api_key(), query)
        except tmdb.TmdbOffline:
            return {"found": False, "error": "offline"}
        except Exception as e:  # noqa: BLE001
            return {"found": False, "error": str(e)}

    def pick_title(self, tmdb_id, media_type):
        """Detaliile complete pentru rezultatul ales din lista."""
        if not self.has_key():
            return {"error": "no_key"}
        try:
            return search.pick(self.get_api_key(), tmdb_id, media_type)
        except tmdb.TmdbOffline:
            return {"error": "offline"}
        except Exception as e:  # noqa: BLE001
            return {"error": str(e)}

    #history
    def add_to_history(self, item):
        return history.add(item)

    def get_history(self):
        return history.list_all()

    def set_rating(self, item_id, rating):
        return history.set_rating(item_id, rating)

    def update_item(self, item_id, fields):
        return history.update(item_id, fields)

    def delete_item(self, item_id):
        return history.remove(item_id)

    #recommendations & trending
    def get_recommendations(self):
        if not self.has_key():
            return {"ready": False, "reason": "no_key", "items": []}
        try:
            return recommendations.build(self.get_api_key())
        except tmdb.TmdbOffline:
            return {"ready": False, "reason": "offline", "items": []}
        except Exception as e:  # noqa: BLE001
            return {"ready": False, "reason": str(e), "items": []}

    def get_trending(self):
        if not self.has_key():
            return {"ready": False, "reason": "no_key", "items": []}
        try:
            return {"ready": True, "items": trending.build(self.get_api_key())}
        except tmdb.TmdbOffline:
            return {"ready": False, "reason": "offline", "items": []}
        except Exception as e:  # noqa: BLE001
            return {"ready": False, "reason": str(e), "items": []}

    #statistics
    def get_stats(self):
        return statistics.compute()

    #profile / settings
    def get_profile(self):
        return settings.get_profile()

    def save_profile(self, name, avatar):
        return settings.save_profile(name, avatar)
    
    def get_new_releases(self):
        if not self.has_key():
            return {"ready": False, "reason": "no_key", "items": []}
        try:
            items = tmdb.new_releases(self.get_api_key(), 50)
            have = database.watched_keys()
            for i in items:
                i["in_library"] = (i["tmdb_id"], i["media_type"]) in have
            return {"ready": True, "items": items}
        except tmdb.TmdbOffline:
            return {"ready": False, "reason": "offline", "items": []}
        except Exception as e:  # noqa: BLE001
            return {"ready": False, "reason": str(e), "items": []}
