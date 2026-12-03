# Math illustrations · the bookshelf

Live page: https://minhtranlab.github.io/illustrations/ (students reach it from https://minhtranlab.github.io/study/, Math row).

The page is a bookcase: **one shelf per topic**, each illustration is a book standing on its shelf. Tap a book to open the illustration.

## Add a new illustration (2 steps, 1 optional)

1. **Drop the file** into this folder: `illustrations/my-new-tool.html`.
2. **Add ONE entry** to `illustrations.json` (keep the commas right: every entry except the last ends with `,`):

   ```json
   {"title": "Area under a curve", "topic": "Calculus", "description": "Slide the rectangles and watch the area get closer.", "path": "area-under-curve.html", "date": "2026-12-20", "thumb": "thumbs/area-under-curve.webp"}
   ```

3. *(Optional)* **Thumbnail**: a 4:3 picture of the tool in a nice state, 600×450, saved as `thumbs/<same name>.webp` (or .png/.jpg). Without `"thumb"` the book gets a plain teal cover with its title, which also looks fine.

That's all. Push, wait about a minute, reload the page.

## Fields

| Field | Needed? | What it does |
|---|---|---|
| `title` | yes | Name on the book. Keep it short (2 lines max show). |
| `path` | yes | File name of the illustration, relative to this folder. |
| `topic` | yes | Which shelf. Same spelling = same shelf. A new topic makes a new shelf by itself. |
| `description` | recommended | 1–2 sentences under the title (about 3 lines show on the book; the full text shows on hover). |
| `date` | recommended | `YYYY-MM-DD` it was added. Books added in the last 30 days get a **New** badge. Newest book stands first on its shelf. |
| `thumb` | optional | Path to the thumbnail, e.g. `thumbs/name.webp`. |
| `shelf` | optional | Put the book on a shelf with a different name than its topic (e.g. topic "Mixtures", shelf "Algebra"). Leave it out normally. |

## How the page decides things
- Shelves are sorted A → Z by name. Empty shelves never show (a shelf exists only if a book is on it).
- Columns: 1 on phones, 2 from 640 px, 3 from 1024 px. A shelf is as wide as its number of books (up to the full width); the last shelf in a row stretches so the bookcase has no holes. More books than fit → the shelf scrolls sideways.
- Colours: Math teal `#0f766e` (portal Math row), light backgrounds only. Icons in `icons/` are copies of `Brand/math-illustrations/export/` on Minh's Mac.

## Files (owned by 📚 Website · Kệ minh họa)
`index.html` · `shelf.css` · `shelf.js` · `illustrations.json` · `thumbs/` · `icons/` · this README.
The illustration `.html` files belong to the chats that made them.

Re-making the 3 first thumbnails: `Website/Archive/scripts/11_make_thumbs.py` on Minh's Mac (Playwright + Chrome).
