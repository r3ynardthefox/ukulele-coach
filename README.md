# Ukulele Coach

A beginner's ukulele course with a built-in rhythm trainer, tuner, chord charts and practice log. Plain HTML, CSS and JavaScript: no build step and no dependencies. All sounds are generated in the browser, and your progress is saved in the browser on your device.

| Tab | What it does |
|---|---|
| **Learn** | 26 short lessons in 6 units: getting started → pulse and rhythm → first chords → strum patterns → progressions → next steps |
| **Rhythm** | Metronome (40–160 BPM, 4/4 and 3/4), strum-pattern player with chord loops, tap tempo, and a timing check that shows whether you rush or drag |
| **Tune** | Reference notes for G C E A, plus a microphone tuner with a needle |
| **Chords** | 15 chord diagrams you can tap to hear, a one-minute chord-change drill with best scores, and play-along |
| **Log** | Practice timer, streak calendar, last 7 days, session history, backup export and import |

## Run it on your computer

```bash
cd ~/projects/ukulele-coach
python3 -m http.server 8000
```

Open <http://localhost:8000>. The microphone works on `localhost` without HTTPS.

## Put it on your iPhone (free, via GitHub Pages)

The iPhone only allows the microphone on an `https://` address, so host the site:

1. Create a free account at github.com and make a new **public** repository, e.g. `ukulele-coach`.
2. Upload the contents of this folder: on the repository page choose **Add file → Upload files** and drag everything in, keeping the folders. Or use git:
   ```bash
   cd ~/projects/ukulele-coach
   git init && git add . && git commit -m "Ukulele Coach"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/ukulele-coach.git
   git push -u origin main
   ```
3. In the repository go to **Settings → Pages**, set *Source* to **Deploy from a branch**, branch **main**, folder **/ (root)**, then Save.
4. After a minute the site is live at `https://YOUR-NAME.github.io/ukulele-coach/`.
5. Open that address in **Safari** on your iPhone, tap **Share → Add to Home Screen**. It now opens full screen, like an app, and works offline.

## iPhone tips

- **No sound?** Turn up the volume. The app asks Safari to ignore the silent switch, but older iOS versions still mute it. The count and strum grid always flash, so you can follow by eye.
- **Tuner says microphone blocked:** tap **aA** in Safari's address bar → *Website Settings* → *Microphone* → Allow.
- **Timing check:** run **Calibrate** once, and again if you switch to Bluetooth headphones (they add delay).
- **Back up:** your progress lives only in this browser. Use *Log → Export backup* now and then.

## Changing things

- Lessons: `data/lessons.js`, plain text in a simple structure. Add, reorder or rewrite freely.
- Chords: `data/chords.js` (frets and fingers for the G C E A strings).
- Strum patterns: `PATTERNS` in `js/metronome.js`. `D` = down, `U` = up, `-` = skip, one character per half beat.
- After any change to a hosted copy, bump `VERSION` in `sw.js` so phones fetch the new files.
