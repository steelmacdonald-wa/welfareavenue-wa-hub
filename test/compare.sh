#!/bin/bash
# WA Hub page gate: render a candidate build and a reference build with the same fixture, the same
# clock and the same browser, and diff every page snapshot for three identities.
#
# Usage: ./compare.sh <candidate.html> [reference.html]
#   reference.html  the build to compare against. Left out, it is the last committed build
#                   (git show HEAD:build/candidate.html), so the question answered is
#                   "which pages does my change alter?".
# Exit 0 = every page and the chrome are DOM-identical for staff, board and member.
# Exit 1 = something differs; the pages are listed. A release that is meant to change a page
#          shows that page here and no other: read the list before releasing.
# The reference is rendered fresh each run (06/12/26), so there is no stored baseline to go stale
# and none to keep in the repository. Takes about 4 minutes.
set -u
[ $# -ge 1 ] || { echo "usage: ./compare.sh <candidate.html> [reference.html]"; exit 2; }
CAND="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
REF="${2:-}"
[ -n "$REF" ] && REF="$(cd "$(dirname "$REF")" && pwd)/$(basename "$REF")"
cd "$(dirname "$0")"
if [ -z "$REF" ]; then
  REF="$(mktemp /tmp/wa_ref_XXXXXX.html)"
  git show HEAD:build/candidate.html > "$REF" || { echo "compare: no committed build to compare against; pass a reference"; exit 2; }
  echo "reference: the last committed build ($(git rev-parse --short HEAD))"
else
  echo "reference: $REF"
fi
FAIL=0
run () { # label role email name
  local label="$1" role="$2" email="$3" name="$4"
  rm -rf "baseline_$label" "cand_$label"
  node harness.js "$REF"  "baseline_$label" "$role" "$email" "$name" >/dev/null 2>&1
  node harness.js "$CAND" "cand_$label"     "$role" "$email" "$name" >/dev/null 2>&1
  if [ ! -f "baseline_$label/report.json" ] || [ ! -f "cand_$label/report.json" ]; then
    echo "FAILED ($label): the harness did not finish; run node harness.js by hand to see why"; FAIL=1; return
  fi
  if ! diff -rq "baseline_$label/pages" "cand_$label/pages" > "/tmp/diff_$label.txt" 2>&1; then
    echo "DIFF ($label):"; sed -e 's/^Files baseline_[a-z]*\/pages\//  changed: /' -e 's/ and cand_.*//' \
      -e 's/^Only in baseline_[a-z]*\/pages: /  removed: /' -e 's/^Only in cand_[a-z]*\/pages: /  new: /' "/tmp/diff_$label.txt"; FAIL=1
  fi
  if ! cmp -s "baseline_$label/chrome.html" "cand_$label/chrome.html"; then
    echo "DIFF ($label): the chrome (menu, header, pop-ups) differs"; FAIL=1
  fi
  # error parity
  local be ce
  be=$(jq -r '.errors|length' "baseline_$label/report.json")
  ce=$(jq -r '.errors|length' "cand_$label/report.json")
  if [ "$be" != "$ce" ]; then echo "DIFF ($label): error count $be -> $ce"; FAIL=1; fi
  echo "$label: $(ls "cand_$label/pages" | wc -l) pages compared"
}
run staff  staff steel.macdonald@welfareavenue.com "Steel MacDonald"
run board  board consult.tamaraangeline@gmail.com "Tamara Angeline"
run member staff amanda.zoldak@welfareavenue.com "Amanda Zoldak"
if [ "$FAIL" = "0" ]; then echo "ALL GREEN: the candidate is DOM-identical to the reference on every page, all 3 identities"; fi
exit $FAIL
