# The Night Register
1. Upload this folder to your site. Images are read from /core/portraits, /core/portraits_wide and /core/chibi (change `CONFIG.core` in app.js if needed).
2. It needs a web server; opening index.html from disk will not work. To test, put this folder beside `core/`, run `python -m http.server` there and open http://localhost:8000/grimoire/
3. Recommended: run `python make_thumbs.py path/to/core`, then set `CONFIG.thumbs = true`.
4. To add characters, edit characters.json. Each `id` must match its image file names.
