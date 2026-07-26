"""Profilul utilizatorului (nume + poza), salvat local in tabela settings.

Poza o tinem ca 'data URL' (base64) direct in baza de date, ca sa calatoreasca
cu aplicatia (inclusiv pe stick) fara fisiere separate.
"""

from backend import database

DEFAULT_NAME = "Alex"


def get_profile():
    return {
        "name": database.get_setting("profile_name", DEFAULT_NAME),
        "avatar": database.get_setting("profile_avatar", ""),  # data URL sau gol
    }


def save_profile(name, avatar):
    clean_name = (name or "").strip() or DEFAULT_NAME
    database.set_setting("profile_name", clean_name)
    if avatar is not None:                      # None = "nu schimba poza"
        database.set_setting("profile_avatar", avatar)
    return {"ok": True, "profile": get_profile()}
