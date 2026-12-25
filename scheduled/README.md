# Scheduled Blog Queue (PC-Off Auto-Publishing)

This folder powers zero-cost, cloud-based blog publishing via GitHub Actions (`.github/workflows/auto-publish-blogs.yml`).

## Schedule (IST / UTC)
GitHub Actions runs automatically **3× daily**, even when your PC is off or asleep:
- **10:00 AM IST** (`30 4 * * *` UTC)
- **05:00 PM IST** (`30 11 * * *` UTC)
- **09:00 PM IST** (`30 15 * * *` UTC)

*(GitHub cron jobs can occasionally fire 5–15 minutes late — this is normal.)*

## How to Queue a New Blog
1. Add the standalone HTML file to `scheduled/posts/<slug>.html`
2. Add its 16:9 image to `scheduled/assets/<image-name>.jpg`
3. Add a new entry in `scheduled/queue.json` with `"status": "queued"` and `"publishAt": "YYYY-MM-DDTHH:MM:SS+05:30"`
4. Commit and push to `main`

At the next scheduled run after `publishAt`, `scripts/publish-scheduled.mjs`:
- Moves the HTML to `blog/<slug>.html` and image to `assets/<image-name>.jpg`
- Adds the new blog card at the top of `#blogGrid` in `index.html` (plus a filter pill if new category)
- Marks the item `"status": "published"` in `scheduled/queue.json`
- Commits, pushes, and triggers a GitHub Pages rebuild (`POST /pages/builds`)

## Manual Trigger
You can also trigger any run immediately from **GitHub → Actions → Auto-Publish Scheduled Blogs → Run workflow** (with optional `force_id` like `SCH-04` and `dry_run`).

## Optional Email Alerts
To receive automatic emails from GitHub Actions when a blog publishes, add these Repository Secrets (**Settings → Secrets and variables → Actions**):
- `SMTP_HOST` (e.g. `smtp.office365.com`)
- `SMTP_PORT` (`587`)
- `SMTP_USER` (e.g. `pixelcraftbyaman@outlook.com`)
- `SMTP_PASS` (app password / SMTP password)
- `ALERT_TO` (defaults to `amandugg59@gmail.com`)
