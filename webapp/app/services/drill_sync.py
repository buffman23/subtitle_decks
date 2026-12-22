"""Merging drill progress saved from several devices.

A progress document is nested dicts whose leaves are either per-item records like
``{"box": 2, "due": ..., "seen": 5, "correct": 4}`` or lists of ids (unlocked / introduced items).
Two copies merge item by item:

- a record (a dict with a numeric ``seen``): the one answered more times wins, so practice done on the
  phone and on the PC is never lost to the other (on a tie, the incoming copy wins: it's the newest);
- a list: the union, keeping order (something unlocked on either device stays unlocked);
- any other dict: merged key by key;
- anything else (a setting like the current tab): the incoming value.
"""
from typing import Any


def _is_record(value: Any) -> bool:
    return isinstance(value, dict) and isinstance(value.get("seen"), (int, float))


def merge(stored: Any, incoming: Any) -> Any:
    if _is_record(stored) and _is_record(incoming):
        return stored if stored["seen"] > incoming["seen"] else incoming
    if isinstance(stored, dict) and isinstance(incoming, dict):
        out = dict(stored)
        for key, value in incoming.items():
            out[key] = merge(stored[key], value) if key in stored else value
        return out
    if isinstance(stored, list) and isinstance(incoming, list):
        out = list(stored)
        for item in incoming:
            if item not in out:
                out.append(item)
        return out
    return incoming
