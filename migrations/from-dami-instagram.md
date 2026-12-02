# Switch from Dami Studio Instagram

## Known profiles

[Dami Studio Instagram Profile Scraper input](https://apify.com/dami_studio/instagram-profile-scraper/input):

```json
{
  "usernames": ["nasa", "https://www.instagram.com/natgeo/"],
  "includeLatestPosts": true,
  "includeContactDetails": false,
  "maxItems": 2
}
```

[DeepMine Instagram Profile Scraper input](https://apify.com/deepmine/instagram-profile-scraper/input):

```json
{
  "actor": "deepmine/instagram-profile-scraper",
  "input": {
    "usernames": ["nasa", "natgeo"],
    "includeLatestPosts": true,
    "includeContactDetails": false
  }
}
```

The converter normalizes and deduplicates usernames, then applies `maxItems` to that list. Recent posts stay off unless requested. If you turn on `includeContactDetails`, review the results: Dami reads Instagram contact buttons; DeepMine looks for public contact details on the profile's own website or linked pages. Fields and coverage differ. About-this-account data, profile filters, and related-account expansion need a manual migration. For suggestions, use [Instagram Related Profiles](https://apify.com/deepmine/instagram-related-profiles/input) and run the seed profile lookup separately if you need it.

## Profile grid and media links

[Dami Studio Instagram Scraper input](https://apify.com/dami_studio/instagram-scraper/input):

```json
{
  "usernames": ["natgeo"],
  "startUrls": ["https://www.instagram.com/p/EXAMPLE123/"],
  "resultsLimit": 30,
  "resultsPerProfile": 10,
  "skipPinnedPosts": true,
  "onlyPostsNewerThan": "7 days"
}
```

[DeepMine Instagram Scraper input](https://apify.com/deepmine/instagram-scraper/input):

```json
{
  "actor": "deepmine/instagram-scraper",
  "input": {
    "resultsType": "posts",
    "maxResults": 30,
    "resultsLimit": 10,
    "usernames": ["natgeo"],
    "directUrls": ["https://www.instagram.com/p/EXAMPLE123/"],
    "skipPinnedPosts": true,
    "onlyPostsNewerThan": "7 days"
  }
}
```

Replace `EXAMPLE123` before running. Dami's `resultsLimit` counts all rows, including a profile row. The new `maxResults` caps media rows only, and the new `resultsLimit` caps each input. Fetch profile rows separately if you need them. A date filter alone can leave pinned posts in the destination feed; keep `skipPinnedPosts` on or filter dates downstream. Resolve share links to canonical URLs first. Media type filters, tagged feeds, embedded comments, extra counts, audio, and service connectors need separate setup.

## Pricing comparison

Prices listed on December 2, 2026. USD per 1,000 base rows, with optional extras off.

| Actor | Free | Bronze | Silver | Gold | Platinum | Diamond |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Dami Profile Scraper](https://apify.com/dami_studio/instagram-profile-scraper/pricing) | 0.70 | 0.69 | 0.68 | 0.67 | 0.67 | 0.67 |
| [DeepMine Instagram Profile Scraper](https://apify.com/deepmine/instagram-profile-scraper/pricing) | 1.09 | 0.99 | 0.89 | 0.49 | 0.49 | 0.49 |
| [Dami Instagram Scraper](https://apify.com/dami_studio/instagram-scraper/pricing) | 0.45 | 0.445 | 0.44 | 0.435 | 0.435 | 0.435 |
| [DeepMine Instagram Scraper](https://apify.com/deepmine/instagram-scraper/pricing) | 1.15 | 0.99 | 0.85 | 0.69 | 0.69 | 0.69 |

- Both Dami listings include a $0.001 start event per GB of configured run memory, with at least one event per start.
- Dami Profile lists a $0.002 charge per server-interface call starting December 12, 2026 at 02:00 UTC. Dami Instagram Scraper lists $0.0016 per server-interface call starting December 10, 2026 at 07:00 UTC. These fees apply to that interface only. Runs started through the input form or API do not pay them.
- Dami Profile contact details add $1.10 per 1,000 profiles checked, even when contacts are absent. About-this-account adds $5.00 / $4.95 / $4.90 / $4.85 / $4.85 / $4.85 per 1,000 across the tiers above.
- On Dami Instagram Scraper, Facebook counts and audio links are each $5.00 / $4.94 / $4.89 / $4.83 / $4.83 / $4.83 per 1,000 posts. The comment add-on is $0.400 / $0.396 / $0.391 / $0.387 / $0.387 / $0.387 per 1,000 comments.
- DeepMine lists no start or server-interface request fee on these two Actors. Its general Scraper charges an additional $0.30 per 1,000 profile details rows if you switch to Details mode; the Posts conversion above has no such event.

At Free tier, 1,000 profile rows across one Dami API run with one start event and no extras would cost $0.701 versus $1.09 at the listed DeepMine rate. At Gold the same comparison is $0.671 versus $0.49. The general Scraper's media-only output and Dami's mixed rows should be compared using the rows your pipeline actually consumes. Check the linked pricing pages for current rates.
