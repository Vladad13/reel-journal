"""Logica de istoric. E un strat subtire peste database, ca sa tinem
regulile de business (validari) separate de SQL."""

from backend import database


def add(item):
    if not (item.get("title") or "").strip():
        return {"ok": False, "error": "Titlul nu poate fi gol."}
    new_id = database.add(item)
    return {"ok": True, "id": new_id}


def list_all():
    return database.all_items()


def set_rating(item_id, rating):
    rating = max(0, min(5, float(rating)))
    database.update_rating(item_id, rating)
    return {"ok": True}


def update(item_id, fields):
    database.update_fields(item_id, fields)
    return {"ok": True}


def remove(item_id):
    database.delete(item_id)
    return {"ok": True}
