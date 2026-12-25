#!/usr/bin/env node
/**
 * Digital World by Aman — Scheduled Blog Auto-Publisher (Zero Dependencies)
 *
 * Reads `scheduled/queue.json`, finds every item with `status === "queued"`
 * whose `publishAt` timestamp is <= current time (or matching `--force-id`),
 * moves its HTML from `scheduled/posts/` to `blog/` and its image from
 * `scheduled/assets/` to `assets/`, injects a card into `index.html`
 * (newest first) plus a filter pill if needed, and marks the item published.
 *
 * Flags:
 *   --dry-run        Preview changes without writing/moving files
 *   --force-id ID    Publish a specific queued slot immediately regardless of time
 *   --now ISO        Override current timestamp for testing
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const QUEUE_PATH = path.join(ROOT, 'scheduled', 'queue.json');
const INDEX_PATH = path.join(ROOT, 'index.html');
const STAGED_POSTS_DIR = path.join(ROOT, 'scheduled', 'posts');
const STAGED_ASSETS_DIR = path.join(ROOT, 'scheduled', 'assets');
const LIVE_BLOG_DIR = path.join(ROOT, 'blog');
const LIVE_ASSETS_DIR = path.join(ROOT, 'assets');

function parseArgs(argv) {
  const opts = { dryRun: false, forceId: '', nowMs: Date.now() };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--force-id' && argv[i + 1]) {
      opts.forceId = argv[i + 1].trim();
      i += 1;
    } else if (arg === '--now' && argv[i + 1]) {
      const parsed = Date.parse(argv[i + 1]);
      if (Number.isNaN(parsed)) {
        throw new Error(`Invalid --now timestamp: ${argv[i + 1]}`);
      }
      opts.nowMs = parsed;
      i += 1;
    }
  }
  return opts;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ensureFilterPill(indexHtml, categorySlug, categoryLabel) {
  const marker = `data-blog-filter="${categorySlug}"`;
  if (indexHtml.includes(marker)) return indexHtml;

  const filterBarEnd = indexHtml.indexOf('</div>', indexHtml.indexOf('aria-label="Filter blog articles by category"'));
  if (filterBarEnd === -1) return indexHtml;

  const pillLine = `            <button type="button" class="blog-filter-pill" data-blog-filter="${escapeHtml(categorySlug)}" aria-pressed="false">${escapeHtml(categoryLabel)}</button>\n          `;
  return indexHtml.slice(0, filterBarEnd) + pillLine + indexHtml.slice(filterBarEnd);
}

function buildBlogCard(item) {
  const href = `blog/${item.slug}.html`;
  const imgSrc = `assets/${item.image}`;
  const ariaLabel = escapeHtml(`Read article: ${item.title}`);
  const catLabel = escapeHtml(item.categoryLabel);
  const title = escapeHtml(item.title);
  const excerpt = escapeHtml(item.excerpt);
  const alt = escapeHtml(item.imageAlt || item.title);
  const dateLabel = escapeHtml(item.dateLabel || 'Dec 2026');
  const readTime = escapeHtml(item.readTime || '4 min read');
  const wordCount = Number(item.wordCount) || 600;

  return `          <!-- Slot ${escapeHtml(item.id)} (${escapeHtml(item.slotLabel || item.publishAt)}) -->
          <a
            href="${href}"
            class="blog-card spotlight-card reveal"
            data-blog-category="${escapeHtml(item.categorySlug)}"
            aria-label="${ariaLabel}"
          >
            <div class="blog-media">
              <img
                src="${imgSrc}"
                alt="${alt}"
                class="blog-img"
                loading="lazy"
                decoding="async"
              />
              <div class="blog-media__overlay" aria-hidden="true"></div>
              <span class="blog-cat-pill mono">${catLabel}</span>
            </div>
            <div class="blog-body">
              <div class="blog-meta mono">
                <span>Aman</span>
                <span>&middot;</span>
                <span>${readTime}</span>
                <span>&middot;</span>
                <span class="blog-word-badge">${wordCount} words</span>
              </div>
              <h3 class="blog-title">${title}</h3>
              <p class="blog-excerpt">
                ${excerpt}
              </p>
              <div class="blog-footer-row">
                <span class="mono blog-date">${dateLabel}</span>
                <span class="blog-read-cta">Read Article <span class="blog-arrow" aria-hidden="true">&rarr;</span></span>
              </div>
            </div>
          </a>`;
}

function insertCardIntoIndex(indexHtml, item) {
  const href = `href="blog/${item.slug}.html"`;
  if (indexHtml.includes(href)) {
    return { html: indexHtml, inserted: false };
  }

  let updated = ensureFilterPill(indexHtml, item.categorySlug, item.categoryLabel);
  const anchor = '<div class="blog-grid" id="blogGrid">';
  const idx = updated.indexOf(anchor);
  if (idx === -1) {
    throw new Error('Could not locate #blogGrid in index.html');
  }

  const insertAt = idx + anchor.length;
  const card = buildBlogCard(item);
  updated = `${updated.slice(0, insertAt)}\n${card}\n${updated.slice(insertAt)}`;
  return { html: updated, inserted: true };
}

function writeGithubOutput(key, value) {
  const outFile = process.env.GITHUB_OUTPUT;
  if (!outFile) return;
  const delimiter = 'EOF_GHA_OUT';
  const str = String(value);
  if (str.includes('\n')) {
    fs.appendFileSync(outFile, `${key}<<${delimiter}\n${str}\n${delimiter}\n`);
  } else {
    fs.appendFileSync(outFile, `${key}=${str}\n`);
  }
}

function moveOrCopyFile(src, dest, dryRun) {
  if (!fs.existsSync(src)) {
    if (fs.existsSync(dest)) return 'already-live';
    throw new Error(`Missing staged file: ${path.relative(ROOT, src)}`);
  }
  if (dryRun) return 'would-move';
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  fs.unlinkSync(src);
  return 'moved';
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(QUEUE_PATH)) {
    console.log('No scheduled/queue.json found. Nothing to publish.');
    writeGithubOutput('published_count', 0);
    return;
  }

  const queue = JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));
  const siteBase = (queue.siteUrl || 'https://aman52h.github.io/digital-world-by-aman').replace(/\/+$/, '');
  const items = Array.isArray(queue.items) ? queue.items : [];

  const due = items
    .filter((item) => {
      if (item.status !== 'queued') return false;
      if (opts.forceId) return item.id === opts.forceId;
      const ts = Date.parse(item.publishAt);
      return !Number.isNaN(ts) && ts <= opts.nowMs;
    })
    .sort((a, b) => Date.parse(a.publishAt) - Date.parse(b.publishAt));

  if (due.length === 0) {
    console.log(`[${new Date(opts.nowMs).toISOString()}] No queued blogs are due right now.`);
    writeGithubOutput('published_count', 0);
    writeGithubOutput('published_ids', '');
    writeGithubOutput('published_json', '[]');
    return;
  }

  let indexHtml = fs.readFileSync(INDEX_PATH, 'utf8');
  const published = [];
  const usedImages = new Set(
    items.filter((i) => i.status === 'published' && i.image).map((i) => i.image)
  );

  for (const item of due) {
    if (item.image && usedImages.has(item.image)) {
      throw new Error(
        `Duplicate image blocked for ${item.id}: "${item.image}" is already used by another blog. Every blog must have a unique image.`
      );
    }

    const stagedHtml = path.join(STAGED_POSTS_DIR, `${item.slug}.html`);
    const liveHtml = path.join(LIVE_BLOG_DIR, `${item.slug}.html`);
    const htmlResult = moveOrCopyFile(stagedHtml, liveHtml, opts.dryRun);

    let assetResult = 'skipped';
    if (item.image) {
      const stagedImg = path.join(STAGED_ASSETS_DIR, item.image);
      const liveImg = path.join(LIVE_ASSETS_DIR, item.image);
      assetResult = moveOrCopyFile(stagedImg, liveImg, opts.dryRun);
      usedImages.add(item.image);
    }

    const { html: nextIndexHtml, inserted } = insertCardIntoIndex(indexHtml, item);
    indexHtml = nextIndexHtml;

    const url = `${siteBase}/blog/${item.slug}.html`;
    const nowIso = new Date(opts.nowMs).toISOString();

    if (!opts.dryRun) {
      item.status = 'published';
      item.publishedAt = nowIso;
      item.url = url;
    }

    published.push({
      id: item.id,
      title: item.title,
      url,
      slug: item.slug,
      slotLabel: item.slotLabel || item.publishAt,
      categoryLabel: item.categoryLabel,
      htmlResult,
      assetResult,
      cardInserted: inserted
    });

    console.log(
      `${opts.dryRun ? '[DRY-RUN] ' : ''}Published ${item.id}: ${item.title} (${url}) [html=${htmlResult}, asset=${assetResult}, card=${inserted}]`
    );
  }

  if (!opts.dryRun) {
    queue.updatedAt = new Date(opts.nowMs).toISOString();
    fs.writeFileSync(INDEX_PATH, indexHtml, 'utf8');
    fs.writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2) + '\n', 'utf8');
  }

  const ids = published.map((p) => p.id).join(', ');
  const summaryLines = published.map((p) => `- ${p.id}: ${p.title} -> ${p.url}`).join('\n');

  writeGithubOutput('published_count', published.length);
  writeGithubOutput('published_ids', ids);
  writeGithubOutput('published_summary', summaryLines);
  writeGithubOutput('published_json', JSON.stringify(published));

  console.log(`\nTotal ${opts.dryRun ? 'would publish' : 'published'}: ${published.length} (${ids})`);
}

main();
