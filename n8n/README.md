# Import these workflows into n8n

In n8n, create a workflow and choose **Import from File** from its menu. The imports are inactive. Create a generic **Bearer Auth** credential for Apify, then select it in each Apify HTTP Request node. Set or change the cost cap in each Apify node's URL before running. These templates fetch small batches through the synchronous API. If a request times out, check the run in Apify before trying again. For longer jobs, start the run asynchronously and read its dataset after it succeeds.

## Creator outreach to Sheets and CRM

Import [Creator Outreach](instagram-creator-outreach-sheets-crm.json). It finds related accounts, looks up public contacts and profile stats, and keeps one row with a published email per username. It does not send outreach messages.

1. In **Discover Related Profiles**, replace the seed usernames. **Choose Profiles** caps enrichment at 20 distinct handles.
2. Add a sheet tab named `Instagram Leads` with first-row headers `username`, `profile_url`, `email`, `followers`, and `engagement_pct`. Select your Google Sheets credentials and document in **Upsert Google Sheets**. The key is `username`.
3. In **Deliver to HubSpot or Clay**, enter your webhook URL and select credentials if required. The default URL is a placeholder. The request body is `{"leads":[...]}`, with the same fields as Sheets plus `idempotency_key` (for example, `instagram:natgeo`). Use a webhook or adapter that accepts a batch and upserts by that key. Split the batch before delivery if your webhook only accepts one object per request.
4. Run manually. Missing metrics stay empty. An empty shortlist stops the workflow before Sheets or the webhook.

## Brand comments to Slack and Notion

Import [Brand Comments Monitor](instagram-brand-comments-monitor-slack.json).

1. Edit **Configure Targets**. Enter usernames in `profiles` and canonical post or reel URLs in `posts`. Either list can be empty. The workflow reads up to three recent posts per profile and checks at most 25 distinct posts, taking explicit URLs first.
2. In **Archive in Notion**, select a separate Bearer Auth credential for your Notion integration. Share a Notion data source with that integration and replace `REPLACE_WITH_NOTION_DATA_SOURCE_ID` in the node body. Create these properties: `Name` (title), `Comment URL` (URL), `Author` (text), and `Comment` (text).
3. In **Send Slack Alert**, connect Slack OAuth and select a channel the app can post to.
4. Run once manually with test destinations, then activate or publish the hourly schedule. The first scheduled run may include existing comments from the last day. Each check reads up to 20 top-level comments per post and 300 total; raise limits or shorten the interval if busy posts exceed those caps.

The monitor remembers Instagram comment IDs for 30 days after both destinations succeed. n8n saves this state for active trigger runs, so a manual run can repeat deliveries. Keep schedule executions from overlapping. If Notion succeeds and Slack fails, the next run can create duplicate Notion pages; use the stored comment ID in the page title to reconcile retries.
