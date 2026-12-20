# Y Gorwel | The Horizon — 2.1

Welsh-first international news and culture. Nadolig llawen i Polly!

## Install
Copy the contents of this ZIP into the root of the existing Gorwel repository, replacing the existing files. Include the hidden `.github` folder. Commit and push with GitHub Desktop. GitHub Pages should remain configured for main / root. The initial push runs Update Y Gorwel automatically; Actions → Update Y Gorwel → Run workflow is the manual fallback if needed. GitHub Actions must be enabled and able to write to main.

## Updates
Four lead headlines with licensed publisher excerpts are selected at 00:17, 06:17, 12:17 and 18:17 UTC (GitHub may delay scheduled runs). No external service keys, paid API or AI. Uses Python standard library only. The source selection follows the existing rights audit, using original headline links from IPS and four Creative Commons sources with available author attribution. The four lead stories must contain a licensed RSS/Atom description; excerpts use the publisher’s original wording, up to 55 words, and are attributed. IPS is eligible for headline links only, not lead excerpts. No scraped article bodies, images, translations or generated summaries. Other audited sources are not added automatically because their reuse conditions are more restrictive or unclear. Sources may occasionally fail; the last good edition is retained if fewer than four stories from at least two sources are available. The website marks stale data and falls back to the original edition if live JSON cannot be read.

Ranking considers recency (14-day maximum), distinct sources and topics, shared headline terms and constructive keywords. This is a heuristic, not human editorial judgement or confirmation of a story. If there are no comparable headlines, only one original source is shown. Headline languages are unchanged. The bilingual interface and original cultural supplement are preserved; the supplement is explicitly marked as archival and is not automatically refreshed. The current public main branch is fetched directly so bot commits do not require a Pages rebuild.

Tested five feeds and generated four real headlines with source descriptions on 21 December 2026 NZ time. The scheduled workflow has not run on GitHub until installed there.
