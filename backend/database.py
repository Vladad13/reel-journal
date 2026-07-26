"""Stratul de baza de date (SQLite).

Important pentru varianta .exe: baza de date se salveaza LANGA executabil,
nu in folderul temporar in care PyInstaller despacheteaza aplicatia. Asa
istoricul tau ramane si calatoreste cu stick-ul.
"""

import os
import sys
import json
import sqlite3
from datetime import datetime


def base_dir():
    """Folderul unde traieste aplicatia (langa .exe, sau radacina proiectului in dev)."""
    if getattr(sys, "frozen", False):          # rulam ca .exe (PyInstaller)
        return os.path.dirname(sys.executable)
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


DB_PATH = os.path.join(base_dir(), "reeljournal.db")


def _connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init():
    with _connect() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS history (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                tmdb_id       INTEGER,
                media_type    TEXT,
                title         TEXT NOT NULL,
                year          TEXT,
                genres        TEXT DEFAULT '[]',
                overview      TEXT DEFAULT '',
                poster        TEXT DEFAULT '',
                where_to_watch TEXT DEFAULT '',
                status        TEXT DEFAULT 'Watched',
                rating        REAL DEFAULT 0,
                date_added    TEXT
            )
        """)
        # tabela simpla cheie-valoare pentru profil / preferinte (Settings)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                key   TEXT PRIMARY KEY,
                value TEXT
            )
        """)
        _migrate(conn)
        conn.commit()


def _migrate(conn):
    """Adauga coloane noi la baze de date existente, fara sa strice datele."""
    cols = [r[1] for r in conn.execute("PRAGMA table_info(history)").fetchall()]
    if "notes" not in cols:
        conn.execute("ALTER TABLE history ADD COLUMN notes TEXT DEFAULT ''")


def get_setting(key, default=""):
    with _connect() as conn:
        row = conn.execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
    return row["value"] if row else default


def set_setting(key, value):
    with _connect() as conn:
        conn.execute("""
            INSERT INTO settings (key, value) VALUES (?, ?)
            ON CONFLICT(key) DO UPDATE SET value=excluded.value
        """, (key, value))
        conn.commit()


def add(item):
    with _connect() as conn:
        cur = conn.execute("""
            INSERT INTO history
                (tmdb_id, media_type, title, year, genres, overview, poster,
                 where_to_watch, status, rating, notes, date_added)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
        """, (
            item.get("tmdb_id"),
            item.get("media_type", "movie"),
            item.get("title", "").strip(),
            item.get("year", ""),
            json.dumps(item.get("genres", [])),
            item.get("overview", ""),
            item.get("poster", ""),
            item.get("where_to_watch", ""),
            item.get("status", "Watched"),
            float(item.get("rating", 0) or 0),
            item.get("notes", ""),
            datetime.now().strftime("%Y-%m-%d"),
        ))
        conn.commit()
        return cur.lastrowid


def all_items():
    with _connect() as conn:
        rows = conn.execute("SELECT * FROM history ORDER BY date_added DESC, id DESC").fetchall()
    return [_row_to_dict(r) for r in rows]


def update_rating(item_id, rating):
    with _connect() as conn:
        conn.execute("UPDATE history SET rating=? WHERE id=?", (float(rating), item_id))
        conn.commit()


def update_fields(item_id, fields):
    allowed = {"where_to_watch", "status", "rating", "notes"}
    sets = {k: v for k, v in fields.items() if k in allowed}
    if not sets:
        return
    cols = ", ".join(f"{k}=?" for k in sets)
    with _connect() as conn:
        conn.execute(f"UPDATE history SET {cols} WHERE id=?", (*sets.values(), item_id))
        conn.commit()


def delete(item_id):
    with _connect() as conn:
        conn.execute("DELETE FROM history WHERE id=?", (item_id,))
        conn.commit()


def watched_keys():
    """Set de (tmdb_id, media_type) deja in istoric - ca sa nu recomandam ce ai vazut."""
    keys = set()
    for r in all_items():
        if r["tmdb_id"]:
            keys.add((r["tmdb_id"], r["media_type"]))
    return keys


def _row_to_dict(row):
    d = dict(row)
    try:
        d["genres"] = json.loads(d.get("genres") or "[]")
    except (json.JSONDecodeError, TypeError):
        d["genres"] = []
    return d