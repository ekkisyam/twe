# Search discoverability

TestingWithEkki uses crawlable, server-rendered localized pages as the source of truth for search and generative-engine discovery.

- Public English and Indonesian pages emit localized title, description, Open Graph, Twitter, canonical, and hreflang metadata.
- Account, administrative, error, and verification destinations use `noindex, nofollow` and are excluded from the sitemap.
- JSON-LD uses stable `@id` references for TestingWithEkki, Ekki Syam Sugiardi, the WebSite, articles, and learning resources.
- `robots.txt` allows ordinary search/reference retrieval, keeps OAI-SearchBot allowed, and blocks the configured training crawlers. Production Cloudflare rules remain authoritative for the deployed edge policy.

A concise `public/llms.txt` index is shipped alongside HTML, JSON-LD, `robots.txt`, and the sitemap so retrieval tools have a clean entry point to Learn, Practice, Labs, Live Classes (`Ngulik Playwright`), About, and Contact. Keep it synchronized whenever top-level public surfaces change.
