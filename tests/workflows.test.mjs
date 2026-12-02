import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

function read(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

const outreach = read('../n8n/instagram-creator-outreach-sheets-crm.json');
const monitor = read('../n8n/instagram-brand-comments-monitor-slack.json');
const contracts = read('./actor-input-contracts.json');
const asItems = (rows) => rows.map((json) => ({ json }));
const asResponse = (rows) => asItems([{ body: rows }]);
const node = (workflow, name) => workflow.nodes.find((entry) => entry.name === name);

function run(workflow, name, items = [], upstream = {}, staticData = {}, globals = {}) {
  const accessor = (values) => ({ first: () => values[0], all: () => values });
  const code = node(workflow, name).parameters.jsCode;
  const keys = Object.keys(globals);
  return new Function('$input', '$', '$getWorkflowStaticData', ...keys, code)(
    accessor(items), (other) => accessor(upstream[other]), () => staticData, ...Object.values(globals),
  );
}

function checkValue(key, value, rule) {
  if (rule.type === 'integer') assert(Number.isInteger(value), key);
  else if (rule.type === 'array') assert(Array.isArray(value), key);
  else assert.equal(typeof value, rule.type, key);
  if (rule.enum) assert(rule.enum.includes(value), key);
  if ('minimum' in rule) assert(value >= rule.minimum, key);
  if ('maximum' in rule) assert(value <= rule.maximum, key);
  if ('minItems' in rule) assert(value.length >= rule.minItems, key);
  if ('maxItems' in rule) assert(value.length <= rule.maxItems, key);
  if (rule.pattern) assert.match(value, new RegExp(rule.pattern), key);
  if (rule.items) for (const item of value) checkValue(key + '[]', item, rule.items);
}

function checkActorInput(workflow, name, body) {
  const url = new URL(node(workflow, name).parameters.url);
  const actor = url.pathname.split('/')[3].replace('~', '/');
  const { required, properties } = contracts[actor];
  assert(Number(url.searchParams.get('maxTotalChargeUsd')) > 0);
  required.forEach((key) => assert(Object.hasOwn(body, key), 'required ' + key));
  for (const [key, value] of Object.entries(body)) {
    assert(Object.hasOwn(properties, key), actor + ' does not expose ' + key);
    checkValue(key, value, properties[key]);
  }
}

test('both inactive workflow imports have reachable nodes and valid connections', () => {
  for (const workflow of [outreach, monitor]) {
    assert.equal(workflow.active, false);
    assert.deepEqual(workflow.pinData, {});
    const nodes = new Map(workflow.nodes.map((n) => [n.name, n]));
    assert.equal(nodes.size, workflow.nodes.length);
    assert.equal(new Set(workflow.nodes.map((n) => n.id)).size, nodes.size);
    const queue = workflow.nodes.filter((n) => /Trigger$/.test(n.type)).map((n) => n.name);
    const visited = new Set();
    while (queue.length) {
      const name = queue.shift();
      if (visited.has(name)) continue;
      visited.add(name);
      for (const output of workflow.connections[name]?.main ?? []) {
        for (const edge of output) {
          assert(nodes.has(edge.node), edge.node);
          assert.equal(edge.type, 'main');
          assert.equal(edge.index, 0);
          queue.push(edge.node);
        }
      }
    }
    assert.equal(visited.size, nodes.size);
  }
  assert.equal(monitor.connections['Have Profile Targets'].main[1][0].node, 'Choose Posts');
  assert.equal(monitor.connections['Send Slack Alert'].main[0][0].node, 'Remember Delivered IDs');
});

test('outreach caps lookups, filters missing contacts, and upserts by handle', () => {
  checkActorInput(outreach, 'Discover Related Profiles', JSON.parse(node(outreach, 'Discover Related Profiles').parameters.jsonBody));
  assert.deepEqual(run(outreach, 'Choose Profiles', asResponse([])), []);
  const [enrich] = run(outreach, 'Choose Profiles', asResponse([
    { username: 'Nasa' }, { username: ' nasa ' }, { username: 'hidden', isPrivate: true },
    ...Array.from({ length: 30 }, (_, i) => ({ username: 'creator_' + i })),
  ]));
  checkActorInput(outreach, 'Enrich Public Contacts', enrich.json);
  assert.equal(enrich.json.usernames.length, 20);
  assert.equal(enrich.json.usernames[0], 'nasa');
  assert(!enrich.json.usernames.includes('hidden'));
  const leads = run(outreach, 'Prepare Leads', asResponse([
    { username: 'nasa', contactEmail: null },
    { username: 'NASA', contactEmail: ' Outreach@example.org ', followersCount: 100, engagementRate: 0 },
    { username: 'nasa', contactEmail: 'duplicate@example.org' },
    { username: 'natgeo', emails: ['not-an-address', 'info@example.org'] },
    { username: 'hidden', isPrivate: true, contactEmail: 'hidden@example.org' },
  ]));
  assert.deepEqual(leads.map(({ json }) => [json.username, json.email, json.engagement_pct]), [
    ['nasa', 'outreach@example.org', 0], ['natgeo', 'info@example.org', ''],
  ]);
  const sheet = node(outreach, 'Upsert Google Sheets').parameters;
  assert.equal(sheet.options.cellFormat, 'RAW');
  assert.deepEqual(sheet.columns.matchingColumns, ['username']);
  const batch = run(outreach, 'Build CRM Batch', [], { 'Prepare Leads': leads })[0].json;
  assert.deepEqual(batch.leads.map((lead) => lead.idempotency_key), ['instagram:nasa', 'instagram:natgeo']);
});

test('comment monitor handles mixed or direct-only targets and uses verified input keys', () => {
  const defaults = run(monitor, 'Configure Targets');
  checkActorInput(monitor, 'List Recent Posts', defaults[0].json.profileInput);
  const config = asItems([{ posts: ['https://www.instagram.com/reel/EXAMPLE/?igsh=abc'] }]);
  const explicitOnly = run(monitor, 'Choose Posts', config, { 'Configure Targets': config });
  assert.deepEqual(explicitOnly[0].json.directUrls, ['https://www.instagram.com/reel/EXAMPLE/']);
  const [comments] = run(monitor, 'Choose Posts', asResponse([
    { url: 'https://www.instagram.com/p/EXAMPLE/' },
    { url: 'https://www.instagram.com/p/ANOTHER/' },
    { url: 'https://example.org/p/IGNORED/' },
  ]), { 'Configure Targets': config });
  checkActorInput(monitor, 'Fetch Comments', comments.json);
  assert.deepEqual(comments.json.directUrls, [
    'https://www.instagram.com/reel/EXAMPLE/', 'https://www.instagram.com/p/ANOTHER/',
  ]);
});

test('comment monitor escapes Slack text and remembers delivered IDs across runs', () => {
  const fresh = '17907664950429082';
  const seen = '17907664950429083';
  const old = '17907664950429084';
  const state = { delivered: { [seen]: Date.now(), [old]: Date.now() - 40 * 86400000 } };
  const postUrl = 'https://www.instagram.com/p/EXAMPLE/';
  const rows = asResponse([
    { id: seen, postUrl }, { id: fresh, postUrl, ownerUsername: 'viewer', text: '<!channel> hello & welcome' },
    { id: fresh, postUrl }, { id: 'bad', postUrl }, { id: '5', postUrl: 'https://example.org/p/EXAMPLE/' },
  ]);
  const comments = run(monitor, 'Find Unseen Comments', rows, {}, state);
  assert.deepEqual(comments.map(({ json }) => json.id), [fresh]);
  assert.equal(comments[0].json.url, postUrl + 'c/' + fresh + '/');
  const upstream = { 'Find Unseen Comments': comments };
  const digest = run(monitor, 'Build Slack Digest', [], upstream)[0].json.text;
  assert.match(digest, /&lt;!channel&gt; hello &amp; welcome/);
  assert.doesNotMatch(digest, /<!channel>/);
  assert.deepEqual(run(monitor, 'Remember Delivered IDs', [], upstream, state), asItems([{ archived: 1 }]));
  assert(!Object.hasOwn(state.delivered, old));
  assert.deepEqual(run(monitor, 'Find Unseen Comments', rows, {}, state), []);
});
