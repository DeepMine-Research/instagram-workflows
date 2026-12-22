# Switch from Apify Instagram

## Posts, reels, and details

[Apify Instagram Scraper input](https://apify.com/apify/instagram-scraper/input):

```json
{
  "directUrls": ["https://www.instagram.com/nasa/"],
  "resultsType": "posts",
  "resultsLimit": 12,
  "onlyPostsNewerThan": "14 days",
  "addParentData": true
}
```

[DeepMine Instagram Scraper input](https://apify.com/deepmine/instagram-scraper/input):

```json
{
  "actor": "deepmine/instagram-scraper",
  "input": {
    "resultsType": "posts",
    "directUrls": ["https://www.instagram.com/nasa/"],
    "addParentData": true,
    "resultsLimit": 12,
    "onlyPostsNewerThan": "14 days"
  }
}
```

`resultsLimit` is per target. For search, the converter accepts `search`, `searchType`, and `searchLimit`. Use one direct or search input at a time when comparing results. Search coverage can differ. `dataSource` on destination feed rows contains the source URL; review any downstream logic that expects a source label. For a mix of modes, make separate requests. Mentions and stories do not convert to this Actor. For stories, choose [Instagram Stories Scraper](https://apify.com/deepmine/instagram-stories-scraper/input) and enter usernames directly.

## Comments

[Apify Instagram Scraper input](https://apify.com/apify/instagram-scraper/input):

```json
{
  "directUrls": ["https://www.instagram.com/p/EXAMPLE123/"],
  "resultsType": "comments",
  "resultsLimit": 25
}
```

[DeepMine Instagram Comments Scraper input](https://apify.com/deepmine/instagram-comments-scraper/input):

```json
{
  "actor": "deepmine/instagram-comments-scraper",
  "input": {
    "directUrls": ["https://www.instagram.com/p/EXAMPLE123/"],
    "sortCommentsBy": "NEWEST_FIRST",
    "resultsLimit": 25
  }
}
```

Replace `EXAMPLE123` with a real post or reel shortcode. If you supply a supported date filter, the converter renames `onlyPostsNewerThan` to `onlyCommentsNewerThan`. Use direct media URLs. The destination example returns top-level comment rows.

## Profile-only input

[Apify Instagram Profile Scraper input](https://apify.com/apify/instagram-profile-scraper/input):

```json
{"usernames": ["nasa", "natgeo"], "includeAboutSection": false}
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

About-this-account data is outside this mapping. If your pipeline requires join date or country, review coverage before switching.

## Pricing comparison

Prices checked on December 21, 2026. Platinum and Diamond prices of other Actors were last read on December 2, 2026, so check their pricing pages for those plans. USD per 1,000 matching rows, in Apify pricing tier order. No start or server-interface request fee is listed for the DeepMine routes shown.

| Actor and event | Free | Bronze | Silver | Gold | Platinum | Diamond |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Apify Instagram Scraper](https://apify.com/apify/instagram-scraper/pricing), result | 2.70 | 2.30 | 1.90 | 1.50 | 0.90 | 0.50 |
| [DeepMine Instagram Scraper](https://apify.com/deepmine/instagram-scraper/pricing), result | 0.08 | 0.08 | 0.08 | 0.08 | 0.08 | 0.08 |
| [DeepMine Instagram Comments Scraper](https://apify.com/deepmine/instagram-comments-scraper/pricing), comment | 0.09 | 0.09 | 0.08 | 0.07 | 0.07 | 0.07 |
| [Apify Instagram Profile Scraper](https://apify.com/apify/instagram-profile-scraper/pricing), profile | 2.60 | 2.30 | 2.00 | 1.60 | 1.10 | 0.50 |
| [DeepMine Instagram Profile Scraper](https://apify.com/deepmine/instagram-profile-scraper/pricing), profile | 0.49 | 0.49 | 0.47 | 0.45 | 0.45 | 0.45 |

DeepMine Instagram Scraper charges the same flat rate per row in every mode, including profile details in Details mode, with no add-on events. The optional About-this-account event on Apify Instagram Profile Scraper adds $7.00 / $6.00 / $5.00 / $4.00 / $3.00 / $2.50 per 1,000 across those tiers. Apify lists no start fee on either comparison Actor. Visit the pricing links for current rates.
