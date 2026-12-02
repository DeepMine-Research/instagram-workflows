---
name: preternix-instagram
description: Prepare Instagram Actor inputs for profiles, related creators, posts, comments, and media. Use when migrating inputs or configuring an Instagram workflow.
---

# Prepare an Instagram workflow

Open the repository's [Actor guide](../../../README.md) to choose a tool. Use the source-specific [migration guide](../../../migrations/README.md) if the user already has an Apify or Dami Studio input. For automation, start with the [n8n imports](../../../n8n/README.md).

1. Match the input to the task. Use usernames for profile lookups, seed usernames for related profiles, and post or reel URLs for comments and downloads.
2. Check the Actor's Input and Pricing tabs. Use a small result limit and a run charge cap. Describe separate enrichment charges when they apply.
3. Show the proposed Actor, input JSON, and run options. Ask before starting a paid run unless the user already authorized it.
4. For returned rows, preserve the profile, post, or comment URL. Report missing fields as unavailable. Review public business contacts before importing a shortlist or composing outreach.

Example bounded lookup for `deepmine/instagram-profile-scraper`:

```json
{
  "usernames": ["nasa", "natgeo"],
  "maxResults": 2,
  "includeLatestPosts": false,
  "includeReels": false
}
```

Use the Claude client's credential setup for [the MCP server](../../../mcp/server.json).
