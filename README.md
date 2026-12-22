# shadowizzherz.github.io

My portfolio. Plain HTML, CSS and JavaScript, no build step and no libraries.

- `index.html` holds every project as a list row. The spiral gallery and the shortlist are built from those rows, so adding a row adds the project everywhere. Update the count in the button, the heading and the meta tags too.
- `style.css` has the colours at the top, for day and night.
- `app.js` has one block per effect. `engine()` runs an effect only while it is on screen and moving, then lets it sleep.

Preview it with `python3 -m http.server`.

The campus in the hero is five layers rendered from my team's shuttle prototype. Map data © OpenStreetMap contributors (ODbL). Font: Mona Sans, SIL Open Font License, see `fonts/OFL.txt`. Globe outline: Natural Earth.

`index.html` loads `style.css` and `app.js` with a `?v=` tag. Change the tag when you edit either file, or returning visitors keep the old copy for a while.
