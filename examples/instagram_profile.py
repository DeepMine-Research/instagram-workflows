#!/usr/bin/env python3
"""Read one public profile and print its dataset as JSON."""
import json
import os
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

URL = ("https://api.apify.com/v2/acts/deepmine~instagram-profile-scraper/"
       "run-sync-get-dataset-items?clean=true&maxTotalChargeUsd=0.05")


def main():
    token = os.environ.get("APIFY_TOKEN")
    if not token:
        sys.exit("Set APIFY_TOKEN before running this example.")
    body = Path(__file__).with_name("profile-input.json").read_bytes()
    request = Request(URL, data=body, headers={
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    })
    try:
        with urlopen(request, timeout=300) as response:
            rows = json.load(response)
    except HTTPError as exc:
        sys.exit(f"Apify returned HTTP {exc.code}. Check access and the run in Apify Console.")
    except (URLError, TimeoutError, ValueError):
        sys.exit("Could not read the dataset. Check Apify Console before retrying.")
    if not isinstance(rows, list):
        sys.exit("Apify did not return a dataset array. Check the run in Apify Console.")
    print(json.dumps(rows, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
