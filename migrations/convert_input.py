#!/usr/bin/env python3
"""Translate a supported Instagram Actor input locally. No API calls."""
import argparse
import json
import re
import sys
from pathlib import Path

FLAGSHIP = "deepmine/instagram-scraper"
PROFILE = "deepmine/instagram-profile-scraper"
COMMENTS = "deepmine/instagram-comments-scraper"
APIFY = "apify/instagram-scraper"
APIFY_PROFILE = "apify/instagram-profile-scraper"
DAMI = "dami_studio/instagram-scraper"
DAMI_PROFILE = "dami_studio/instagram-profile-scraper"
SOURCES = (APIFY, APIFY_PROFILE, DAMI, DAMI_PROFILE)
DATE = (r"(?:[0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])"
        r"(?:T[0-2][0-9]:[0-5][0-9](?::[0-5][0-9])?(?:\.[0-9]+)?Z?)?"
        r"|[0-9]+\s*(?:minute|hour|day|week|month|year)s?)")
HOST = r"(?:https://)?(?:www\.)?instagram\.com/"
HANDLE = r"[A-Za-z0-9_.]{1,30}"
MEDIA = r"(?:p|reel|tv)/[A-Za-z0-9_-]+"
URL = HOST + r"([A-Za-z0-9._/-]+?)/?(?:[?#][^\s]*)?"
PROFILE_URL = HOST + "(" + HANDLE + r")/?(?:[?#][^\s]*)?"
RESERVED = {"p", "reel", "reels", "tv", "share", "explore", "stories",
            "accounts", "direct"}


def reject(key, reason="is unsupported"):
    raise ValueError(f"{key}: {reason}")


def fields(data, allowed):
    for key in data:
        if key not in allowed:
            reject(key)


def options(data, out, names):
    for key in names:
        if key in data:
            if not isinstance(data[key], bool):
                reject(key, "expected a boolean")
            out[key] = data[key]


def disabled(data, key, neutral=False):
    if key in data and (type(data[key]) is not type(neutral) or data[key] != neutral):
        reject(key, "has no verified equivalent; remove or disable it")


def integer(data, key, minimum=1, maximum=9007199254740991):
    value = data[key]
    if (type(value) not in (int, float) or not minimum <= value <= maximum
            or value % 1 != 0):
        reject(key, f"expected an integer from {minimum} to {maximum}")
    return int(value)


def strings(data, key):
    value = data.get(key, [])
    if not isinstance(value, list) or any(not isinstance(s, str) or not s.strip() for s in value):
        reject(key, "expected an array of nonempty strings")
    return [s.strip() for s in value]


def handle(value, key):
    match = re.fullmatch(PROFILE_URL, value)
    name = (match[1] if match else value.removeprefix("@")).lower()
    if not re.fullmatch(HANDLE, name) or name in RESERVED or not name.strip("."):
        reject(key, "expected an Instagram username or profile URL")
    return name


def urls(data, key, media_only=False, allow_explore=False):
    result = []
    for url in strings(data, key):
        match = re.fullmatch(URL, url)
        path = match[1] if match else ""
        if re.fullmatch(MEDIA, path):
            pass
        elif not media_only and re.fullmatch(HANDLE, path):
            path = handle(path, key)
        elif not media_only and allow_explore and re.fullmatch(
            r"explore/(?:tags/[A-Za-z0-9._-]+|locations/[0-9]+(?:/[A-Za-z0-9._-]+)?)",
            path,
        ):
            pass
        else:
            reject(key, "expected a supported Instagram URL for this mode")
        result.append("https://www.instagram.com/" + path + "/")
    return result


def copy_date(data, out, target="onlyPostsNewerThan"):
    key = "onlyPostsNewerThan"
    if key not in data or data[key] == "":
        return
    if not isinstance(data[key], str) or not re.fullmatch(DATE, data[key], re.ASCII):
        reject(key, "use a supported UTC date or a window such as '7 days'")
    out[target] = data[key]


def apify_scraper(data):
    fields(data, {"resultsType", "directUrls", "resultsLimit", "onlyPostsNewerThan",
                  "search", "searchType", "searchLimit", "addParentData"})
    mode = data.get("resultsType", "posts")
    if mode not in ("posts", "reels", "details", "comments"):
        reject("resultsType", "choose posts, reels, details or comments")
    direct = urls(data, "directUrls", media_only=mode == "comments", allow_explore=True)
    search = data.get("search", "")
    if not isinstance(search, str):
        reject("search", "expected a string")
    search = search.strip()
    if not direct and not search:
        reject("directUrls", "provide at least one URL or a search query")
    if mode == "comments":
        if search or "searchType" in data or "searchLimit" in data:
            reject("search", "comments require direct post or reel URLs")
        disabled(data, "addParentData")
        out = {"directUrls": direct, "sortCommentsBy": "NEWEST_FIRST"}
        target, date_key = COMMENTS, "onlyCommentsNewerThan"
    else:
        out = {"resultsType": mode}
        if direct:
            out["directUrls"] = direct
        if search:
            out["search"] = search
        if "searchType" in data:
            if data["searchType"] not in ("hashtag", "profile", "place", "user"):
                reject("searchType", "choose hashtag, profile, place or user")
            out["searchType"] = data["searchType"]
        if "searchLimit" in data:
            out["searchLimit"] = integer(data, "searchLimit", 1, 250)
        options(data, out, ["addParentData"])
        target, date_key = FLAGSHIP, "onlyPostsNewerThan"
    if "resultsLimit" in data:
        out["resultsLimit"] = integer(data, "resultsLimit", 1, 100000 if mode == "comments" else 9007199254740991)
    copy_date(data, out, date_key)
    return target, out


def profile(data, dami):
    allowed = {"usernames", "includeAboutSection"}
    if dami:
        allowed = {"usernames", "includeAccountAbout", "includeContactDetails",
                   "includeLatestPosts", "maxItems", "maxRelatedProfiles"}
        disabled(data, "includeAccountAbout")
        disabled(data, "maxRelatedProfiles", 0)
    else:
        disabled(data, "includeAboutSection")
    fields(data, allowed)
    names = list(dict.fromkeys(handle(name, "usernames") for name in strings(data, "usernames")))
    if not names:
        reject("usernames", "provide at least one Instagram profile")
    if dami and len(strings(data, "usernames")) > 1000:
        reject("usernames", "Dami Profile accepts at most 1000 entries")
    if "maxItems" in data:
        names = names[:integer(data, "maxItems", 1, 1000)]
    out = {"usernames": names, "includeLatestPosts": not dami, "includeContactDetails": False}
    if dami:
        options(data, out, ["includeLatestPosts", "includeContactDetails"])
    return PROFILE, out


def dami_scraper(data):
    flags = ("includeReelsTabOnly", "posterCountsOnLinks", "includeFacebookCounts", "includeAudioLink")
    fields(data, {"usernames", "startUrls", "onlyPostsNewerThan", "skipPinnedPosts",
                  "postTypes", "resultsLimit", "resultsPerProfile", "commentsAsRows", *flags})
    for key in flags:
        disabled(data, key)
    if "commentsAsRows" in data and integer(data, "commentsAsRows", 0, 5000):
        reject("commentsAsRows", "use the separate Comments Scraper for comment rows")
    if data.get("postTypes", "all") != "all":
        reject("postTypes", "only 'all' maps to the profile grid")
    total = integer(data, "resultsLimit", 1, 5000) if "resultsLimit" in data else 50
    per = integer(data, "resultsPerProfile", 1, 5000) if "resultsPerProfile" in data else total
    out = {"resultsType": "posts", "maxResults": total, "resultsLimit": min(per, total)}
    names = list(dict.fromkeys(handle(name, "usernames") for name in strings(data, "usernames")))
    direct = urls(data, "startUrls")
    if not names and not direct:
        reject("startUrls", "provide an Instagram URL or a username")
    if names:
        out["usernames"] = names
    if direct:
        out["directUrls"] = direct
    options(data, out, ["skipPinnedPosts"])
    copy_date(data, out)
    return FLAGSHIP, out


def convert(source, data):
    """Return (actor slug, input dict); reject options without a verified mapping."""
    if not isinstance(data, dict):
        raise ValueError("input must be a JSON object")
    if source == APIFY:
        return apify_scraper(data)
    if source in (APIFY_PROFILE, DAMI_PROFILE):
        return profile(data, source == DAMI_PROFILE)
    if source == DAMI:
        return dami_scraper(data)
    raise ValueError("unknown source Actor")


def parse_constant(_):
    raise ValueError("input must contain standard JSON values")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", choices=SOURCES)
    parser.add_argument("path", help="path to input JSON, or '-' for stdin")
    args = parser.parse_args()
    try:
        raw = sys.stdin.read() if args.path == "-" else Path(args.path).read_text(encoding="utf-8")
        actor, payload = convert(args.source, json.loads(raw, parse_constant=parse_constant))
    except (ValueError, OSError) as exc:
        parser.exit(2, f"Conversion failed: {exc}\n")
    print(json.dumps({"actor": actor, "input": payload}, indent=2))


if __name__ == "__main__":
    main()
