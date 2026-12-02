#!/usr/bin/env node
import { readFile } from 'node:fs/promises';

const url = 'https://api.apify.com/v2/acts/deepmine~instagram-profile-scraper/run-sync-get-dataset-items?clean=true&maxTotalChargeUsd=0.05';

async function main() {
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error('Set APIFY_TOKEN before running this example.');
  const body = await readFile(new URL('./profile-input.json', import.meta.url));
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(300000),
    });
  } catch {
    throw new Error('Could not reach Apify. Check Apify Console before retrying.');
  }
  if (!response.ok) {
    throw new Error('Apify returned HTTP ' + response.status + '. Check access and the run in Apify Console.');
  }
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Apify did not return a dataset array.');
  console.log(JSON.stringify(rows, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
