---
name: Expo SDK package maturity
description: Installing Expo modules when very recent package releases are blocked by registry minimum-age policy.
---

If a new Expo SDK's newest module releases are temporarily blocked by the package registry's minimum-age policy, install explicit compatible versions matching the SDK that have already passed the age window rather than repeatedly retrying latest.

**Why:** The package source can reject otherwise valid modules shortly after publication, while stable SDK-compatible releases remain available.

**How to apply:** Check Expo's SDK compatibility table and pin mature matching versions for only the blocked modules; keep the project SDK unchanged.
