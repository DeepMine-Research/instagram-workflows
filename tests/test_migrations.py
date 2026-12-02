import json
import os
from pathlib import Path
import re
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "migrations"))
from convert_input import APIFY, APIFY_PROFILE, DAMI, DAMI_PROFILE, convert  # noqa: E402


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


CONTRACTS = read_json(ROOT / "tests/actor-input-contracts.json")
SCHEMA_FIELDS = {"type", "enum", "minimum", "maximum", "minItems", "maxItems", "pattern", "items"}


def validator_shape(schema):
    return {key: validator_shape(value) if key == "items" else value
            for key, value in schema.items() if key in SCHEMA_FIELDS}


class MigrationTests(unittest.TestCase):
    def check_value(self, key, value, spec):
        types = {"string": (str,), "integer": (int,), "boolean": (bool,), "array": (list,)}
        self.assertIn(type(value), types[spec["type"]], key)
        if "enum" in spec:
            self.assertIn(value, spec["enum"], key)
        if "minimum" in spec:
            self.assertGreaterEqual(value, spec["minimum"], key)
        if "maximum" in spec:
            self.assertLessEqual(value, spec["maximum"], key)
        if "pattern" in spec:
            self.assertRegex(value, spec["pattern"], key)
        if "minItems" in spec:
            self.assertGreaterEqual(len(value), spec["minItems"], key)
        if "maxItems" in spec:
            self.assertLessEqual(len(value), spec["maxItems"], key)
        if "items" in spec:
            for item in value:
                self.check_value(key + "[]", item, spec["items"])

    def check_input(self, actor, payload):
        contract = CONTRACTS[actor]
        self.assertLessEqual(set(contract["required"]), set(payload), actor)
        for key, value in payload.items():
            self.assertIn(key, contract["properties"], actor)
            self.check_value(key, value, contract["properties"][key])

    def check_pair(self, source, data, expected):
        actor, payload = convert(source, data)
        self.assertEqual({"actor": actor, "input": payload}, expected)
        node = subprocess.run(
            ["node", "migrations/convert_input.mjs", source, "-"], cwd=ROOT,
            input=json.dumps(data), capture_output=True, text=True, check=True,
        )
        self.assertEqual(json.loads(node.stdout), expected)
        self.check_input(actor, payload)

    def test_published_examples(self):
        pages = {
            "from-apify-instagram.md": [APIFY, APIFY, APIFY_PROFILE],
            "from-dami-instagram.md": [DAMI_PROFILE, DAMI],
        }
        for page, sources in pages.items():
            text = (ROOT / "migrations" / page).read_text(encoding="utf-8")
            examples = [json.loads(raw) for raw in re.findall(r"\x60{3}json\n(.*?)\n\x60{3}", text, re.S)]
            self.assertEqual(len(examples), len(sources) * 2)
            for i, source in enumerate(sources):
                with self.subTest(page=page, source=source, example=i):
                    self.check_pair(source, *examples[i*2:i*2+2])

    def test_search_and_comment_date_conversion(self):
        self.check_pair(APIFY, {
            "resultsType": "reels", "search": "#travel", "searchType": "hashtag", "searchLimit": 3,
        }, {"actor": "deepmine/instagram-scraper", "input": {
            "resultsType": "reels", "search": "#travel", "searchType": "hashtag", "searchLimit": 3,
        }})
        self.check_pair(APIFY, {
            "resultsType": "details", "search": "nasa", "searchType": "profile", "searchLimit": 1,
        }, {"actor": "deepmine/instagram-scraper", "input": {
            "resultsType": "details", "search": "nasa", "searchType": "profile", "searchLimit": 1,
        }})
        self.check_pair(APIFY, {
            "resultsType": "comments", "directUrls": ["instagram.com/reel/EXAMPLE/?source=demo"],
            "onlyPostsNewerThan": "7 days",
        }, {"actor": "deepmine/instagram-comments-scraper", "input": {
            "directUrls": ["https://www.instagram.com/reel/EXAMPLE/"],
            "sortCommentsBy": "NEWEST_FIRST", "onlyCommentsNewerThan": "7 days",
        }})

    def test_dami_caps_and_profile_defaults(self):
        self.check_pair(DAMI_PROFILE, {
            "usernames": ["@NASA", "https://www.instagram.com/nasa/", "natgeo", "adidas"],
            "includeContactDetails": True, "maxItems": 2, "maxRelatedProfiles": 0,
        }, {"actor": "deepmine/instagram-profile-scraper", "input": {
            "usernames": ["nasa", "natgeo"], "includeLatestPosts": False, "includeContactDetails": True,
        }})
        self.check_pair(DAMI, {
            "startUrls": ["https://www.instagram.com/p/EXAMPLE/"], "resultsLimit": 2, "resultsPerProfile": 5,
        }, {"actor": "deepmine/instagram-scraper", "input": {
            "resultsType": "posts", "directUrls": ["https://www.instagram.com/p/EXAMPLE/"],
            "maxResults": 2, "resultsLimit": 2,
        }})

    def test_refuses_changes_that_need_a_manual_migration(self):
        cases = [
            (APIFY, {"resultsType": "mentions"}, "resultsType"),
            (APIFY, {"resultsType": "comments", "directUrls": ["instagram.com/natgeo"]}, "directUrls"),
            (APIFY, {"directUrls": ["https://instagram.com.example.org/nasa/"]}, "directUrls"),
            (APIFY, {"search": "nasa", "searchLimit": 251}, "searchLimit"),
            (APIFY, {"search": "nasa", "resultsLimit": True}, "resultsLimit"),
            (APIFY, {"search": "nasa", "onlyPostsNewerThan": "yesterday"}, "onlyPostsNewerThan"),
            (APIFY_PROFILE, {"usernames": ["nasa"], "includeAboutSection": True}, "includeAboutSection"),
            (DAMI_PROFILE, {"usernames": ["nasa"], "maxRelatedProfiles": 2}, "maxRelatedProfiles"),
            (DAMI_PROFILE, {"usernames": ["nasa"], "minFollowers": 10}, "minFollowers"),
            (DAMI, {"usernames": ["nasa"], "resultsPerProfile": 0}, "resultsPerProfile"),
            (DAMI, {"usernames": ["nasa"], "includeFacebookCounts": True}, "includeFacebookCounts"),
            (DAMI, {"usernames": ["nasa"], "commentsAsRows": 1}, "commentsAsRows"),
            (DAMI, {"startUrls": [{"url": "https://www.instagram.com/nasa/"}]}, "startUrls"),
            (DAMI, {"startUrls": ["https://www.instagram.com/share/p/EXAMPLE/"]}, "startUrls"),
            (DAMI, {}, "startUrls"),
        ]
        for source, data, key in cases:
            with self.subTest(source=source, key=key):
                with self.assertRaisesRegex(ValueError, key):
                    convert(source, data)
                for argv in (["node", "migrations/convert_input.mjs"],
                             [sys.executable, "migrations/convert_input.py"]):
                    run = subprocess.run(
                        argv + [source, "-"], cwd=ROOT, input=json.dumps(data),
                        capture_output=True, text=True,
                    )
                    self.assertEqual(run.returncode, 2)
                    self.assertIn(key, run.stderr)
                    self.assertEqual(run.stdout, "")

    def test_quickstart_and_skill_payloads(self):
        skill = (ROOT / ".claude/skills/preternix-instagram/SKILL.md").read_text(encoding="utf-8")
        example = re.search(r"\x60{3}json\n(.*?)\n\x60{3}", skill, re.S).group(1)
        for payload in (read_json(ROOT / "examples/profile-input.json"), json.loads(example)):
            self.check_input("deepmine/instagram-profile-scraper", payload)

    @unittest.skipUnless(os.environ.get("INSTAGRAM_INPUT_SCHEMAS"), "no Actor checkouts configured")
    def test_contracts_match_actual_input_schema_files(self):
        base = Path(os.environ["INSTAGRAM_INPUT_SCHEMAS"])
        suffix = os.environ.get("INSTAGRAM_SCHEMA_DIR_SUFFIX", "")
        for actor, contract in CONTRACTS.items():
            with self.subTest(actor=actor):
                slug = actor.split("/")[1]
                original = read_json(base / (slug + suffix) / ".actor/input_schema.json")
                self.assertEqual(contract["required"], original.get("required", []))
                for key, shape in contract["properties"].items():
                    self.assertEqual(shape, validator_shape(original["properties"][key]), f"{actor}:{key}")


if __name__ == "__main__":
    unittest.main()
