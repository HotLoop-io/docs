#!/usr/bin/env bash
# Tests the Language Guide rules (SalesVoice.Guide*). Run from the repo root: bash tools/sales-voice-gate/tests/run.sh
# rejected/ holds the three press drafts Eric rejected on 2026-12-21: every one must be flagged, and every fault family must show up.
# approved/ holds Eric's rewrites of them: no Guide rule may fire. guide-bad/ and guide-good/ hold the guide's own Bad and Good examples.
set -u
cd "$(dirname "$0")/.."
VALE=${VALE:-vale}
CFG=$([ -f vale-gate/.vale.ini ] && echo vale-gate/.vale.ini || echo .vale.ini)
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
for d in rejected approved guide-bad guide-good; do for f in tests/$d/*.md; do cp "$f" "$T/embernet.ai__$d-$(basename "$f" .md).page.md"; done; done
"$VALE" --config "$CFG" --output=JSON "$T" > "$T/out.json" || true
python3 -I - "$T/out.json" <<'PY'
import json, sys, collections
data = json.load(open(sys.argv[1]))
hits = collections.defaultdict(lambda: collections.Counter())
for path, alerts in data.items():
    name = path.split("embernet.ai__")[-1]
    for a in alerts:
        r = a["Check"].split(".")[-1]
        if r.startswith("Guide"):
            hits[name][r] += 1
fail = []
def rules(prefix): return {n: c for n, c in hits.items() if n.startswith(prefix)}
for n in sorted(n for n in hits if n.startswith("rejected-")):
    print("rejected:", n.replace(".page.md", ""), dict(hits[n]))
for n in sorted(n for n in hits if n.startswith("approved-") or n.startswith("guide-good-")):
    print("FAIL approved copy flagged:", n, dict(hits[n])); fail.append(n)
rej = {f"rejected-DRAFT-SPECIAL-{k}.page.md" for k in ("4-hearth-private-ai", "5-embersecurity-arm64", "6-flux-post-quantum")}
for n in rej:
    if n not in hits: print("FAIL rejected draft not flagged:", n); fail.append(n)
need = {"GuideHold": 3, "GuideNegative": 3, "GuideChain": 1, "GuidePostQuantum": 1, "GuideClarity": 1}
total = collections.Counter()
for n in rej: total.update(hits[n])
for r, k in need.items():
    if total[r] < 1: print("FAIL no hit for", r); fail.append(r)
bad = collections.Counter(hits["guide-bad-bad.page.md"])
want = {"GuideHold": 3, "GuideNegative": 6, "GuideChain": 3, "GuidePostQuantum": 5, "GuideClarity": 8, "GuideHeading": 5,
        "GuideBrand": 5, "GuideTrane": 1, "GuidePrice": 3, "GuideSupportHours": 3, "GuidePlumbing": 3, "GuideInternalTerms": 2, "GuideHotLoopOwnership": 2, "GuideTransitions": 2,
        "GuideBanned": 6, "GuideReleaseCount": 1, "GuideNames": 3, "GuideDash": 2, "GuideOpenSource": 1, "GuideFailoverTime": 1}
for r, k in want.items():
    if bad[r] < k: print("FAIL guide's own bad examples: %s hit %d times, expected at least %d" % (r, bad[r], k)); fail.append(r)
print("guide-bad hits:", dict(bad))
print("approved and guide-good hits: none" if not any(n.startswith(("approved-", "guide-good-")) for n in hits) else "")
print("RESULT:", "FAIL" if fail else "PASS")
sys.exit(1 if fail else 0)
PY
