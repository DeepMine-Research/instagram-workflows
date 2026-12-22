# Instagram workflows

Build creator shortlists, monitor public comments, or migrate an existing Instagram scraper input. This kit includes n8n imports, local Python and Node.js converters, and MCP setup for [DeepMine Actors on Apify](https://apify.com/deepmine).

- [Choose an Actor](#choose-an-actor)
- [Import an n8n workflow](n8n/README.md)
- [Migrate from Apify or Dami Studio](migrations/README.md)
- [Connect an MCP client](#connect-an-mcp-client)
- [Run a Python or Node.js example](#run-an-example)

**All-in prices, checked December 15, 2026** (USD per 1,000 results, no start fees):

| Actor | Use it for | Free | Business |
| --- | --- | ---: | ---: |
| [Instagram Scraper](https://apify.com/deepmine/instagram-scraper) | Posts, reels, comments and profile details | $0.08 | $0.08 |
| [Instagram Profile Scraper](https://apify.com/deepmine/instagram-profile-scraper) | Profile stats, bio links and engagement rate | $0.49 | $0.45 |

For comparison, `apify/instagram-scraper` lists $2.70 on Free and $1.50 on Business per 1,000 results, and `apify/instagram-profile-scraper` lists $2.60 and $1.60 per 1,000 profiles.

> **Running 100k+ rows a month?** Email [enterprise@preternix.com](mailto:enterprise@preternix.com) for a free 1,000-row side-by-side test and a Business plan cost projection.

## Copy-paste quickstart

Each snippet runs [Instagram Scraper](https://apify.com/deepmine/instagram-scraper) by its permanent Actor ID, `wUmOKV5HV0IaQ4r4d`, which stays the same even if the Actor is renamed. `maxTotalChargeUsd` stops the run at $0.05, well above what this small test costs at the price above.

Copy your `APIFY_TOKEN` from the [Apify integrations settings](https://console.apify.com/settings/integrations) first.

**Python** (`pip install "apify-client>=2.5"`)

```python
import os
from decimal import Decimal

from apify_client import ApifyClient

client = ApifyClient(os.environ["APIFY_TOKEN"])
run = client.actor("wUmOKV5HV0IaQ4r4d").call(  # Instagram Scraper
    run_input={
        "directUrls": ["https://www.instagram.com/nasa/"],
        "resultsType": "posts",
        "resultsLimit": 10,
    },
    max_total_charge_usd=Decimal("0.05"),
)
if not isinstance(run, dict):  # apify-client 3 returns an object
    run = {"defaultDatasetId": run.default_dataset_id}
for item in client.dataset(run["defaultDatasetId"]).iterate_items():
    print(item)
```

**Node.js or TypeScript** (`npm install apify-client`, save as `quickstart.mjs` or `quickstart.ts`)

```typescript
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });
const run = await client.actor('wUmOKV5HV0IaQ4r4d').call( // Instagram Scraper
  {
    directUrls: ['https://www.instagram.com/nasa/'],
    resultsType: 'posts',
    resultsLimit: 10,
  },
  { maxTotalChargeUsd: 0.05 },
);
const { items } = await client.dataset(run.defaultDatasetId).listItems();
console.log(items);
```

**cURL** (waits for the run, then prints the dataset as JSON)

```bash
curl -sS -X POST "https://api.apify.com/v2/acts/wUmOKV5HV0IaQ4r4d/run-sync-get-dataset-items?maxTotalChargeUsd=0.05" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"directUrls":["https://www.instagram.com/nasa/"],"resultsType":"posts","resultsLimit":10}'
```

Ready inputs in [examples/presets](examples/presets), each checked against the Actor's input schema on December 15, 2026:

- [`quickstart.json`](examples/presets/quickstart.json): the input above, the 10 latest posts of one profile.
- [`hashtag-reels.json`](examples/presets/hashtag-reels.json): 20 reels for one hashtag.
- [`post-comments.json`](examples/presets/post-comments.json): 20 comments from one public post.

The same ID is on the Actor's **API** tab in Apify Console. The name `deepmine/instagram-scraper` works too (`deepmine~instagram-scraper` in REST URLs).

## Choose an Actor

Input fields below are JSON keys. Open the linked Input tab for the full schema and defaults.

| Actor | Use it for | Input to start with |
| --- | --- | --- |
| [Instagram Profile Scraper](https://apify.com/deepmine/instagram-profile-scraper/input) | Read known profiles and their stats | `usernames`, `includeLatestPosts` |
| [Instagram Related Profiles](https://apify.com/deepmine/instagram-related-profiles/input) | Find accounts suggested for a seed profile | `usernames`, `mode: "related"`, `maxResultsPerProfile` |
| [Instagram Scraper](https://apify.com/deepmine/instagram-scraper/input) | Read posts, reels, details, or comments | `directUrls`, `resultsType`, `resultsLimit` |
| [Instagram Comments Scraper](https://apify.com/deepmine/instagram-comments-scraper/input) | Track comments on specific posts or reels | `directUrls`, `resultsLimit`, `onlyCommentsNewerThan` |
| [Instagram Hashtag Scraper](https://apify.com/deepmine/instagram-hashtag-scraper/input) | Find public posts or reels by hashtag | `hashtags`, `resultsType`, `resultsLimit` |
| [Instagram Stories Scraper](https://apify.com/deepmine/instagram-stories-scraper/input) | Read currently available stories or highlights | `usernames`, `content: "stories"` |
| [Instagram Email Scraper](https://apify.com/deepmine/instagram-email-scraper/input) | Find contact details published by known profiles | `usernames`, `includeContactDetails`, `includeStats` |
| [Instagram Video Downloader](https://apify.com/deepmine/instagram-video-downloader/input) | Get media from post or reel links | `postUrls`, `dataDetailLevel` |
| [Instagram Reels Scraper](https://apify.com/deepmine/instagram-reels-scraper/input) | Read reels from profiles | `profiles`, `maxReelsPerProfile` |
| [Instagram Trending Reels](https://apify.com/deepmine/instagram-trending-reels/input) | Discover reels by topic | `keywords`, `maxResultsPerKeyword` |
| [Instagram Influencer Finder](https://apify.com/deepmine/instagram-influencer-finder/input) | Find creators from search terms or seeds | `searchQueries`, `minFollowers`, `maxResults` |
| [Instagram User Search](https://apify.com/deepmine/instagram-user-search/input) | Find accounts by keyword | `keywords`, `maxResults` |
| [Instagram Reel Transcript Scraper](https://apify.com/deepmine/instagram-reel-transcript-scraper/input) | Read available reel transcripts | `profiles`, `includeTranscript`, `maxReelsPerProfile` |

Stats and contacts can be absent. Keep a missing metric distinct from zero, review any outreach list before use, and use only media you have permission to download.

## Connect an MCP client

Merge the server entry from [mcp/server.json](mcp/server.json) into a client that supports remote MCP servers, such as Cursor. For clients with a remote connector UI, copy the URL from that entry. Sign in to Apify when prompted. The URL selects the Instagram tools in the table above. The server runs remotely, and calling an Actor can incur charges.

Try: “Prepare an Instagram Profile Scraper input for `nasa` and `natgeo` with recent posts disabled. Show the payload and price before running.”

The [Claude skill](.claude/skills/preternix-instagram/SKILL.md) in this repository helps choose an Actor and assemble inputs. Open the repo as a Claude Code project to use it.

## Run an example

Set `APIFY_TOKEN` in your shell through your usual secret manager. The examples read one public profile and set a maximum Actor charge of $0.05. They use Python 3.9+ or Node.js 20+ with no packages to install.

```sh
python3 examples/instagram_profile.py
node examples/instagram-profile.mjs
```

Both scripts use [Apify's synchronous dataset endpoint](https://docs.apify.com/api/v2/act-run-sync-get-dataset-items-post). Use the [asynchronous run endpoint](https://docs.apify.com/api/v2/act-runs-post) and fetch the dataset separately for jobs that can take more than five minutes.

## Validate locally

These checks use fixtures and make no network calls:

```sh
python3 -m unittest discover -s tests
node --test tests/workflows.test.mjs
```

The Python suite checks both converters against the included schema subset. To check against Actor source checkouts, set `INSTAGRAM_INPUT_SCHEMAS` to a folder with one subfolder per Actor slug (without the publisher), each containing its `.actor/input_schema.json`. If your checkout folders share a suffix, set `INSTAGRAM_SCHEMA_DIR_SUFFIX` too. The tests then verify the checked-in constraints against those files.
