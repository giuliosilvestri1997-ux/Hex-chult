# Hexbound

A lightweight, no-install hex-crawl journal for tracking a Dungeons & Dragons map. It runs in any modern browser and saves your expedition to that browser's local storage—no account or server required.

## Run it

Open `index.html` in a browser, or serve this folder with any static web server. For example:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Use the map

- Select a hex to open its field journal.
- Record its terrain, mark it explored, and add up to 500 characters of notes.
- Check the progress bar as your party explores.
- Use the + and − controls to zoom the map.
- Choose **Start over** to clear this browser's saved expedition.

The map currently has a fixed 10 × 8 grid. Data is saved locally in the browser and is not synced between devices. Clearing browser storage will erase the saved map.
