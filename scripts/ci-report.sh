#!/usr/bin/env bash
# Waits for the latest CI run on a branch, then prints only what matters:
# each job's result and, for failed jobs, the failing tests and their errors.
#
#   npm run ci:report                 # current branch
#   npm run ci:report -- my-branch
set -euo pipefail

branch="${1:-$(git rev-parse --abbrev-ref HEAD)}"
repo="$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null || git remote get-url origin | sed -E 's#.*github.com[:/]([^/]+/[^/.]+)(\.git)?#\1#')"
head_sha="$(git rev-parse HEAD)"

# GitHub runs no CI on a PR that conflicts with its base, so a conflict would
# otherwise look like a run that never starts.
owner="${repo%%/*}"
pr="$(gh api "repos/$repo/pulls?head=$owner:$branch&state=open" --jq '.[0].number // empty')"
if [ -n "$pr" ]; then
  for _ in $(seq 1 6); do
    mergeable="$(gh api "repos/$repo/pulls/$pr" --jq '.mergeable | tostring')"
    [ "$mergeable" != null ] && break
    sleep 5
  done
  if [ "$mergeable" = false ]; then
    base="$(gh api "repos/$repo/pulls/$pr" --jq .base.ref)"
    echo "PR #$pr conflicts with $base, so CI won't run. Merge $base in: git fetch origin $base && git merge origin/$base"
    exit 3
  fi
fi

run_id=""
for _ in $(seq 1 30); do
  run_id="$(gh api "repos/$repo/actions/runs?branch=$branch&per_page=5" \
    --jq "[.workflow_runs[] | select(.name == \"CI\" and .head_sha == \"$head_sha\")][0].id // empty")"
  [ -n "$run_id" ] && break
  sleep 10
done
[ -n "$run_id" ] || { echo "No CI run found for $branch at ${head_sha:0:7}. Pushed?"; exit 2; }

echo "CI run $run_id for $branch @ ${head_sha:0:7}"
while [ "$(gh api "repos/$repo/actions/runs/$run_id" --jq .status)" != completed ]; do sleep 20; done

conclusion="$(gh api "repos/$repo/actions/runs/$run_id" --jq .conclusion)"
gh api "repos/$repo/actions/runs/$run_id/jobs" --jq '.jobs[] | "  \(.name): \(.conclusion)"'

if [ "$conclusion" != success ]; then
  for job in $(gh api "repos/$repo/actions/runs/$run_id/jobs" --jq '.jobs[] | select(.conclusion == "failure") | .id'); do
    echo
    echo "── failures in job $job ──"
    gh api "repos/$repo/actions/jobs/$job/logs" 2>/dev/null \
      | sed -E 's/^[0-9TZ:.-]+ //; s/\x1b\[[0-9;]*m//g' \
      | grep -E '✘|##\[error\]|FAIL |Error:|Expected|Received|✗ |npm error' \
      | awk '!seen[$0]++' | head -60
  done
fi
echo
echo "Result: $conclusion"
[ "$conclusion" = success ]
