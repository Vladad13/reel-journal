"""Reel Journal - punctul de pornire.

Deschide fereastra desktop, incarca interfata din frontend/ si o conecteaza
la backend prin obiectul Api.
"""

import os
import sys

import webview

from backend.api import Api


def frontend_path():
    """Calea catre index.html - functioneaza si in dev, si in .exe (PyInstaller)."""
    if getattr(sys, "frozen", False):
        base = sys._MEIPASS  # folderul temporar unde PyInstaller pune resursele
    else:
        base = os.path.dirname(os.path.abspath(__file__))
    return os.path.join(base, "frontend", "index.html")


def main():
    api = Api()
    webview.create_window(
        title="Reel Journal",
        url=frontend_path(),
        js_api=api,
        width=1180,
        height=780,
        min_size=(980, 640),
        background_color="#efe6d5",
    )
    webview.start()


if __name__ == "__main__":
    main()
