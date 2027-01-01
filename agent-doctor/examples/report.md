# Agent Doctor — log triage

Inspected non-empty lines: 9
Lines with recognized signals: 6
Unclassified/error-like lines: 1
Other lines: 2
Malformed JSON-looking lines: 0

## Quota or billing limit
- Signal occurrences: 1
- Sample line numbers: 6
- Suggested next check: Check the provider's usage and billing limits. A retry alone may not restore quota.

## Authentication failure
- Signal occurrences: 1
- Sample line numbers: 3
- Suggested next check: Verify the intended credential is active and loaded in the correct environment. Do not paste keys into a ticket.

## Context length limit
- Signal occurrences: 1
- Sample line numbers: 5
- Suggested next check: Reduce prompt/history or split the task. Check the actual model context and reserved output.

## Rate limit or 429 response
- Signal occurrences: 1
- Sample line numbers: 2
- Suggested next check: Check whether the provider reported rate limiting or exhausted quota. If rate-limited, respect Retry-After when present and use bounded backoff with jitter; retry writes only when safe.

## Timeout or unknown outcome
- Signal occurrences: 1
- Sample line numbers: 4
- Suggested next check: Inspect the last completed operation and reconcile whether it already succeeded. Increase timeouts only after understanding the bottleneck.

## Agent step or recursion limit
- Signal occurrences: 1
- Sample line numbers: 7
- Suggested next check: Review stop conditions, repeated tools and the last successful step. Do not simply increase the loop limit.

## Unclassified lines
Review sample line numbers locally: 8

Signals are heuristic, not confirmed root causes. Counts may overlap across categories. No raw log text or identifiers are included. Review before sharing.
