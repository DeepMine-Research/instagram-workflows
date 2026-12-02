# Migrate an Instagram input

Use the source Actor slug and a file containing only its input JSON. Both converters run locally, need no packages, and emit `{"actor": "...", "input": {...}}`. Use the `actor` field to choose the destination and send only `input` as the new Actor request body. Use `-` in place of a filename to read standard input.

```sh
python3 migrations/convert_input.py apify/instagram-scraper old-input.json
node migrations/convert_input.mjs dami_studio/instagram-profile-scraper old-input.json
```

| Source | Destination |
| --- | --- |
| `apify/instagram-scraper` | `deepmine/instagram-scraper` for posts, reels, or details; `deepmine/instagram-comments-scraper` for comments |
| `apify/instagram-profile-scraper` | `deepmine/instagram-profile-scraper` |
| `dami_studio/instagram-profile-scraper` | `deepmine/instagram-profile-scraper` for a list of known profiles |
| `dami_studio/instagram-scraper` | `deepmine/instagram-scraper` for post and reel rows |

The tools reject options that need a manual decision and exit with status 2. Configure run options such as `maxTotalChargeUsd` separately. Test a bounded sample before switching scheduled jobs, and check the output fields your application reads.

- [Switch from Apify Instagram](from-apify-instagram.md)
- [Switch from Dami Studio Instagram](from-dami-instagram.md)
