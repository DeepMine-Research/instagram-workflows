#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const FLAGSHIP = 'deepmine/instagram-scraper';
const PROFILE = 'deepmine/instagram-profile-scraper';
const COMMENTS = 'deepmine/instagram-comments-scraper';
const APIFY = 'apify/instagram-scraper';
const APIFY_PROFILE = 'apify/instagram-profile-scraper';
const DAMI = 'dami_studio/instagram-scraper';
const DAMI_PROFILE = 'dami_studio/instagram-profile-scraper';
const SOURCES = [APIFY, APIFY_PROFILE, DAMI, DAMI_PROFILE];
const DATE = /^(?:[0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])(?:T[0-2][0-9]:[0-5][0-9](?::[0-5][0-9])?(?:\.[0-9]+)?Z?)?|[0-9]+[ \t\n\r\f\v]*(?:minute|hour|day|week|month|year)s?)$(?![\s\S])/;
const URL = /^(?:https:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._/-]+?)\/?(?:[?#][^\s]*)?$/;
const PROFILE_URL = /^(?:https:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9_.]{1,30})\/?(?:[?#][^\s]*)?$/;
const HANDLE = /^[A-Za-z0-9_.]{1,30}$/;
const MEDIA = /^(?:p|reel|tv)\/[A-Za-z0-9_-]+$/;
const RESERVED = new Set(['p', 'reel', 'reels', 'tv', 'share', 'explore', 'stories', 'accounts', 'direct']);
const has = (data, key) => Object.hasOwn(data, key);
const get = (data, key, fallback) => has(data, key) ? data[key] : fallback;

function reject(key, reason = 'is unsupported') {
  throw new Error(key + ': ' + reason);
}

function fields(data, allowed) {
  for (const key of Object.keys(data)) if (!allowed.includes(key)) reject(key);
}

function options(data, out, names) {
  for (const key of names) {
    if (!has(data, key)) continue;
    if (typeof data[key] !== 'boolean') reject(key, 'expected a boolean');
    out[key] = data[key];
  }
}

function disabled(data, key, neutral = false) {
  if (has(data, key) && data[key] !== neutral) {
    reject(key, 'has no verified equivalent; remove or disable it');
  }
}

function integer(data, key, minimum = 1, maximum = Number.MAX_SAFE_INTEGER) {
  const value = data[key];
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    reject(key, 'expected an integer from ' + minimum + ' to ' + maximum);
  }
  return value;
}

function strings(data, key) {
  const value = get(data, key, []);
  if (!Array.isArray(value) || value.some((s) => typeof s !== 'string' || !s.trim())) {
    reject(key, 'expected an array of nonempty strings');
  }
  return value.map((s) => s.trim());
}

function handle(value, key) {
  const name = (value.match(PROFILE_URL)?.[1] ?? value.replace(/^@/, '')).toLowerCase();
  if (!HANDLE.test(name) || RESERVED.has(name) || !name.replaceAll('.', '')) {
    reject(key, 'expected an Instagram username or profile URL');
  }
  return name;
}

function urls(data, key, mediaOnly = false, allowExplore = false) {
  return strings(data, key).map((url) => {
    let path = url.match(URL)?.[1] ?? '';
    if (!MEDIA.test(path)) {
      if (!mediaOnly && HANDLE.test(path)) path = handle(path, key);
      else if (mediaOnly || !allowExplore || !/^explore\/(?:tags\/[A-Za-z0-9._-]+|locations\/[0-9]+(?:\/[A-Za-z0-9._-]+)?)$/.test(path)) {
        reject(key, 'expected a supported Instagram URL for this mode');
      }
    }
    return 'https://www.instagram.com/' + path + '/';
  });
}

function copyDate(data, out, target = 'onlyPostsNewerThan') {
  const key = 'onlyPostsNewerThan';
  if (!has(data, key) || data[key] === '') return;
  if (typeof data[key] !== 'string' || !DATE.test(data[key])) {
    reject(key, "use a supported UTC date or a window such as '7 days'");
  }
  out[target] = data[key];
}

function apifyScraper(data) {
  fields(data, ['resultsType', 'directUrls', 'resultsLimit', 'onlyPostsNewerThan',
    'search', 'searchType', 'searchLimit', 'addParentData']);
  const mode = get(data, 'resultsType', 'posts');
  if (!['posts', 'reels', 'details', 'comments'].includes(mode)) {
    reject('resultsType', 'choose posts, reels, details or comments');
  }
  const direct = urls(data, 'directUrls', mode === 'comments', true);
  const query = get(data, 'search', '');
  if (typeof query !== 'string') reject('search', 'expected a string');
  const search = query.trim();
  if (!direct.length && !search) reject('directUrls', 'provide at least one URL or a search query');
  let out;
  let target;
  let dateKey;
  if (mode === 'comments') {
    if (search || has(data, 'searchType') || has(data, 'searchLimit')) {
      reject('search', 'comments require direct post or reel URLs');
    }
    disabled(data, 'addParentData');
    out = { directUrls: direct, sortCommentsBy: 'NEWEST_FIRST' };
    target = COMMENTS;
    dateKey = 'onlyCommentsNewerThan';
  } else {
    out = { resultsType: mode };
    if (direct.length) out.directUrls = direct;
    if (search) out.search = search;
    if (has(data, 'searchType')) {
      if (!['hashtag', 'profile', 'place', 'user'].includes(data.searchType)) {
        reject('searchType', 'choose hashtag, profile, place or user');
      }
      out.searchType = data.searchType;
    }
    if (has(data, 'searchLimit')) out.searchLimit = integer(data, 'searchLimit', 1, 250);
    options(data, out, ['addParentData']);
    target = FLAGSHIP;
    dateKey = 'onlyPostsNewerThan';
  }
  if (has(data, 'resultsLimit')) {
    out.resultsLimit = integer(data, 'resultsLimit', 1, mode === 'comments' ? 100000 : Number.MAX_SAFE_INTEGER);
  }
  copyDate(data, out, dateKey);
  return { actor: target, input: out };
}

function profile(data, dami) {
  if (dami) {
    disabled(data, 'includeAccountAbout');
    disabled(data, 'maxRelatedProfiles', 0);
    fields(data, ['usernames', 'includeAccountAbout', 'includeContactDetails',
      'includeLatestPosts', 'maxItems', 'maxRelatedProfiles']);
  } else {
    disabled(data, 'includeAboutSection');
    fields(data, ['usernames', 'includeAboutSection']);
  }
  const raw = strings(data, 'usernames');
  let names = [...new Set(raw.map((name) => handle(name, 'usernames')))];
  if (!names.length) reject('usernames', 'provide at least one Instagram profile');
  if (dami && raw.length > 1000) reject('usernames', 'Dami Profile accepts at most 1000 entries');
  if (has(data, 'maxItems')) names = names.slice(0, integer(data, 'maxItems', 1, 1000));
  const out = { usernames: names, includeLatestPosts: !dami, includeContactDetails: false };
  if (dami) options(data, out, ['includeLatestPosts', 'includeContactDetails']);
  return { actor: PROFILE, input: out };
}

function damiScraper(data) {
  const flags = ['includeReelsTabOnly', 'posterCountsOnLinks', 'includeFacebookCounts', 'includeAudioLink'];
  fields(data, ['usernames', 'startUrls', 'onlyPostsNewerThan', 'skipPinnedPosts',
    'postTypes', 'resultsLimit', 'resultsPerProfile', 'commentsAsRows', ...flags]);
  for (const key of flags) disabled(data, key);
  if (has(data, 'commentsAsRows') && integer(data, 'commentsAsRows', 0, 5000)) {
    reject('commentsAsRows', 'use the separate Comments Scraper for comment rows');
  }
  if (get(data, 'postTypes', 'all') !== 'all') reject('postTypes', "only 'all' maps to the profile grid");
  const total = has(data, 'resultsLimit') ? integer(data, 'resultsLimit', 1, 5000) : 50;
  const per = has(data, 'resultsPerProfile') ? integer(data, 'resultsPerProfile', 1, 5000) : total;
  const out = { resultsType: 'posts', maxResults: total, resultsLimit: Math.min(per, total) };
  const names = [...new Set(strings(data, 'usernames').map((name) => handle(name, 'usernames')))];
  const direct = urls(data, 'startUrls');
  if (!names.length && !direct.length) reject('startUrls', 'provide an Instagram URL or a username');
  if (names.length) out.usernames = names;
  if (direct.length) out.directUrls = direct;
  options(data, out, ['skipPinnedPosts']);
  copyDate(data, out);
  return { actor: FLAGSHIP, input: out };
}

export function convert(source, data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('input must be a JSON object');
  if (source === APIFY) return apifyScraper(data);
  if (source === APIFY_PROFILE || source === DAMI_PROFILE) return profile(data, source === DAMI_PROFILE);
  if (source === DAMI) return damiScraper(data);
  throw new Error('unknown source Actor');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , source, file, ...extra] = process.argv;
  if (source === '--help' && !file) {
    console.log('Usage: node migrations/convert_input.mjs SOURCE FILE_OR_STDIN\nSources: ' + SOURCES.join(', '));
  } else if (!SOURCES.includes(source) || !file || extra.length) {
    console.error('Usage: node migrations/convert_input.mjs SOURCE FILE_OR_STDIN\nSources: ' + SOURCES.join(', '));
    process.exitCode = 2;
  } else {
    try {
      const input = JSON.parse(readFileSync(file === '-' ? 0 : file, 'utf8'));
      console.log(JSON.stringify(convert(source, input), null, 2));
    } catch (error) {
      console.error('Conversion failed: ' + (error instanceof SyntaxError ? 'input must contain standard JSON values' : error.message));
      process.exitCode = 2;
    }
  }
}
