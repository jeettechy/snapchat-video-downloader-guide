#!/usr/bin/env python3
"""
Snapchat Public URL & Username Validator CLI
Companion utility for GetInDevice Snapchat Video Downloader & Story Viewer.
"""

import re
import sys
from urllib.parse import urlparse

ALLOWED_DOMAINS = {
    "snapchat.com",
    "www.snapchat.com",
    "t.snapchat.com",
    "story.snapchat.com",
}


def classify_snapchat_input(value: str) -> dict:
    """Validate and classify a public Snapchat share URL or creator username."""
    cleaned = value.strip()
    if not cleaned:
        return {"valid": False, "error": "Empty input provided."}

    if cleaned.startswith(("http://", "https://")):
        parsed = urlparse(cleaned)
        host = parsed.netloc.lower()
        if host not in ALLOWED_DOMAINS:
            return {
                "valid": False,
                "error": f"Domain '{host}' is not an official Snapchat host.",
            }

        if "/spotlight/" in parsed.path:
            content_type = "Spotlight Video"
            endpoint = "https://getindevice.com/snapchat-downloader/"
        elif "/add/" in parsed.path or host == "story.snapchat.com":
            content_type = "Public Creator Story"
            endpoint = "https://getindevice.com/snapchat-story-downloader-viewer/"
        else:
            content_type = "Shared Public Snap"
            endpoint = "https://getindevice.com/snapchat-downloader/"

        return {
            "valid": True,
            "mode": "URL",
            "host": host,
            "content_type": content_type,
            "processor_url": endpoint,
        }

    username = cleaned.lstrip("@")
    if re.match(r"^[a-zA-Z0-9._-]{3,30}$", username):
        return {
            "valid": True,
            "mode": "Username",
            "username": username,
            "content_type": "Public Profile Stories",
            "processor_url": "https://getindevice.com/snapchat-story-downloader-viewer/",
        }

    return {"valid": False, "error": "Invalid Snapchat URL or username format."}


if __name__ == "__main__":
    sample = (
        sys.argv[1]
        if len(sys.argv) > 1
        else "https://www.snapchat.com/spotlight/W7_EDlXWTBiXAEEniNoMPwAAYsample123"
    )
    result = classify_snapchat_input(sample)
    for key, val in result.items():
        print(f"{key}: {val}")
