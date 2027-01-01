#!/usr/bin/env bash
# Decision tests for scripts/indexnow.sh against a fake site, a fake IndexNow endpoint and a local git remote. The case is the hole found on
# 2026-12-31: a ping that failed was lost, because the next deploy's snapshot of the live sitemap already held its pages. The last accepted ping is
# now the tag indexnow-last; a failed ping leaves it where it was and the next deploy names the lost pages again. Run: bash scripts/indexnow.test.sh
set -uo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
T="$(mktemp -d)"; trap 'kill $(jobs -p) 2>/dev/null; rm -rf "$T"' EXIT
fail=0
ok()  { echo "  ok    $*"; }
bad() { echo "  FAIL  $*"; fail=1; }
command -v jq >/dev/null && command -v python3 >/dev/null || { echo "jq and python3 are required"; exit 1; }
KEY=0123456789abcdef0123456789abcdef

mkdir -p "$T/site" "$T/dist"
# the fake site serves $T/site as its root and records POSTs; $T/endpoint is the status the endpoint answers
cat > "$T/srv.py" <<PY
import http.server, os, sys
T=sys.argv[1]
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def send(self,code,body):
        b=body if isinstance(body,bytes) else body.encode(); self.send_response(code); self.send_header("Content-Length",str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        p=T+"/site"+self.path.split("?")[0]
        if os.path.isfile(p): self.send(200,open(p,"rb").read())
        else: self.send(404,"no")
    def do_POST(self):
        n=int(self.headers.get("Content-Length","0")); open(T+"/posts","ab").write(self.rfile.read(n)+b"\n")
        self.send(int(open(T+"/endpoint").read().strip()),"{}")
class S(http.server.ThreadingHTTPServer): allow_reuse_address=True
S(("127.0.0.1",18743),H).serve_forever()
PY
python3 "$T/srv.py" "$T" & sleep 1
echo "$KEY" > "$T/site/$KEY.txt"; echo 200 > "$T/endpoint"; : > "$T/posts"

git init -q --bare "$T/remote.git"
git init -q "$T/w"; cd "$T/w" || exit 1
git var GIT_AUTHOR_IDENT >/dev/null 2>&1 || { git config user.name patrickryan01; git config user.email patrick@fireballz.ai; }
git remote add origin "$T/remote.git"
mkdir -p scripts; cp "$HERE/scripts/indexnow.sh" scripts/
echo a > f; git add -A; git commit -q -m c0; git push -q origin HEAD:main

now=$(date -u +%Y-%m-%dT%H:%M:%SZ)
sm() { # pages as "name lastmod"
  printf '<urlset>'; while read -r n m; do printf '<url><loc>https://embernet.ai/%s</loc><lastmod>%s</lastmod></url>' "$n" "$m"; done; printf '</urlset>'; }
# a deploy: snapshot the live sitemap, build $1 (page list on stdin) into dist, the deploy copies it to the site, then ping
deploy() {
  export HOST=embernet.ai KEY="$KEY" ENTRY=sitemap.xml SITE_BASE_OVERRIDE=http://127.0.0.1:18743 INDEXNOW_ENDPOINT=http://127.0.0.1:18743/indexnow INDEXNOW_DIR="$T/work" RETRY_SLEEP=0
  rm -rf "$T/work"; bash scripts/indexnow.sh snapshot > /dev/null 2>&1
  sm > "$T/dist/sitemap.xml"; cp "$T/dist/sitemap.xml" "$T/site/sitemap.xml"
  : > "$T/posts"; echo c >> f; git commit -qam deploy
  bash scripts/indexnow.sh ping "$T/dist" > "$T/out" 2>&1; echo $?
}
posted() { grep -o 'https://embernet.ai/[a-z0-9]*' "$T/posts" | grep -v "$KEY" | sort -u | tr '\n' ' '; }

# 1. the first deploy has no record: the whole sitemap goes, and the ping is recorded.
rc=$(deploy <<EOF
old 2020-01-01T00:00:00Z
a 2020-01-02T00:00:00Z
EOF
)
[ "$rc" = 0 ] && [ "$(posted)" = "https://embernet.ai/a https://embernet.ai/old " ] && git ls-remote --tags origin | grep -q indexnow-last && ok "the first ping sends the whole sitemap and records indexnow-last" || { bad "first ping wrong rc=$rc posted=$(posted)"; cat "$T/out"; }

# 2. page b is new: only it goes, not the old ones.
rc=$(deploy <<EOF
old 2020-01-01T00:00:00Z
a 2020-01-02T00:00:00Z
b $now
EOF
)
[ "$rc" = 0 ] && [ "$(posted)" = "https://embernet.ai/b " ] && ok "a deploy sends only the new page" || { bad "incremental wrong rc=$rc posted=$(posted)"; cat "$T/out"; }

# 3. the endpoint refuses while page c goes live: the run fails and the record stays where it was.
before=$(git ls-remote --tags origin | grep indexnow-last | cut -f1)
echo 500 > "$T/endpoint"
rc=$(deploy <<EOF
old 2020-01-01T00:00:00Z
a 2020-01-02T00:00:00Z
b $now
c $now
EOF
)
after=$(git ls-remote --tags origin | grep indexnow-last | cut -f1)
[ "$rc" != 0 ] && [ "$before" = "$after" ] && ok "a refused ping fails the run and leaves the record where it was" || { bad "refused ping moved the record or passed rc=$rc"; cat "$T/out"; }

# 4. page d goes live on the next deploy and the endpoint answers again: the page the refused ping lost goes out with it.
echo 200 > "$T/endpoint"
rc=$(deploy <<EOF
old 2020-01-01T00:00:00Z
a 2020-01-02T00:00:00Z
b $now
c $now
d $now
EOF
)
p=$(posted)
case "$p" in *"embernet.ai/c "*"embernet.ai/d "*) c_ok=1;; *) c_ok=0;; esac
[ "$rc" = 0 ] && [ "$c_ok" = 1 ] && ! grep -q 'embernet.ai/old' "$T/posts" && ok "the next deploy sends the page the refused ping lost, and not the old pages" || { bad "lost page not resent rc=$rc posted=$p"; cat "$T/out"; }

[ "$fail" = 0 ] && echo "indexnow: all cases pass" || { echo "indexnow: FAILED"; exit 1; }
