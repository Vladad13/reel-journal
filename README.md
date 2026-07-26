# Reel Journal

A local first desktop application for keeping track of the movies and series you watch. It stores a personal history with ratings and notes, suggests titles based on your history, and shows what is trending and recently released. All personal data stays on your machine in a local SQLite file.

A local first desktop app for Windows. A prebuilt executable is available under Releases; no Python needed to run it.

## Screenshots

Search a title and edit the details before saving:

![Search](screenshots/search.png)

Your personal history with ratings and notes:

![History](screenshots/history.png)

Recommendations based on what you have watched:

![Recommendations](screenshots/recommendations.png)

Statistics and activity over time:

![Statistics](screenshots/statistics.png)

Watchlist of titles you plan to watch:

![Watchlist](screenshots/watchlist.png)

Settings:

![Settings](screenshots/settings.png)

## Features

- Search any movie or series and get title, type, genres, year, poster and description filled in automatically from TMDB, with every field editable before saving.
- Personal history with per title ratings and your own notes.
- Watchlist for titles you plan to watch, with a one click mark as watched action.
- Recommendations based on your history, aggregated from similar titles and weighted by the genres you watch most.
- Trending section showing what is popular this week, and a New releases section for titles that just came out.
- Statistics dashboard with totals, average rating, most watched genres, and a chart of your activity over time by week, month or year.
- Offline aware: personal data works without internet, and the app tells you clearly when a feature needs a connection.

## Tech stack

- Python 3.11
- pywebview for the desktop window
- HTML, CSS and JavaScript for the interface
- SQLite for local storage
- The TMDB API for movie and series data

## Requirements

- Python 3.11 or newer
- A free TMDB API key (v3 auth), available at https://www.themoviedb.org/settings/api

## Setup

Clone the repository and enter the folder:

```
git clone https://github.com/Vladad13/reel-journal.git
cd reel-journal
```

Create and activate a virtual environment:

```
python -m venv venv
venv\Scripts\activate
```

Install the dependencies:

```
pip install -r requirements.txt
```

Add your TMDB key. Create a file named tmdb_key.txt next to main.py and paste your key inside it (the key only, nothing else). The app reads this file first. Alternatively you can set the key in config.py.

Run the app:

```
python main.py
```

## Building a standalone executable

To produce a single .exe that runs without Python installed:

```
pip install pyinstaller
pyinstaller --onefile --add-data "frontend;frontend" main.py
```

The executable is created in the dist folder. Keep tmdb_key.txt next to the executable rather than bundling it, so the key is not embedded in the file you distribute.

## Project structure

```
backend/       Python logic (TMDB access, history, recommendations, statistics)
frontend/      HTML, CSS and JavaScript for the interface
config.py      Configuration, including an optional TMDB key
main.py        Entry point that opens the window
```

## Notes

The database file reeljournal.db and the file tmdb_key.txt are created locally and are not tracked by Git. Each user builds their own history on their own machine, and no data is sent anywhere other than the requests made to TMDB for search results.