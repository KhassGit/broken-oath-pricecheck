"""Offline regression checks for the public game metadata watcher."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from game_data_monitor import game_signal, news_signal


class PublicMonitorTest(unittest.TestCase):
    def setUp(self):
        self.baseline = {
            "game_build": 102,
            "game_data_updated_at": "2026-12-04T16:17:59Z",
            "steam_date": 5,
            "steam_gid": "123456789",
        }
        self.version = {
            "schema": 1,
            "generated_at": "2026-12-05T05:33:19Z",
            "game_data": {"game_build": 102, "patch": "102"},
        }
        self.index = {
            "schema": 2,
            "game_build": 102,
            "patch": "102",
            "files": ["passive_tree.json"],
            "game_data_updated_at": self.baseline["game_data_updated_at"],
        }

    def test_hotfix_and_volatile_timestamp(self):
        self.assertIsNone(game_signal(self.version, self.index, self.baseline))
        self.index["game_data_updated_at"] = "2026-12-04T18:17:59Z"
        self.assertIn(
            "build 102, 20261204T181759Z",
            game_signal(self.version, self.index, self.baseline)["title"],
        )

    def test_partial_publish_and_regression(self):
        self.index["game_build"] = 103
        with self.assertRaisesRegex(ValueError, "not on the same patch"):
            game_signal(self.version, self.index, self.baseline)
        self.index["game_build"] = 102
        self.index["game_data_updated_at"] = "2026-12-04T14:17:59Z"
        with self.assertRaisesRegex(ValueError, "regressed"):
            game_signal(self.version, self.index, self.baseline)

    def test_news_is_not_game_data_and_ignores_unofficial_posts(self):
        items = [
            {"gid": "999999999", "feedname": "unofficial", "date": 50},
            {
                "gid": "123456789",
                "feedname": "steam_community_announcements",
                "date": 5,
            },
        ]
        feed = {"appnews": {"appid": 5452900, "newsitems": items}}
        self.assertIsNone(news_signal(feed, self.baseline))
        items.append(
            {"gid": "123456791", "feedname": "steam_community_announcements", "date": 6}
        )
        signal = news_signal(feed, self.baseline)
        self.assertIn("developer announcement", signal["title"])
        self.assertIn("does not prove", signal["body"])


if __name__ == "__main__":
    unittest.main()
