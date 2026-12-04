#!/usr/bin/env bash
set -euo pipefail

before=${PREVIOUS_MAIN:?Missing previous main commit}
after=${GITHUB_SHA:?Missing promoted main commit}
repository=${GITHUB_REPOSITORY:?Missing GitHub repository}

if [[ "$before" =~ ^0+$ ]]; then
  echo "Skipping initial main branch creation."
  exit 0
fi
git merge-base --is-ancestor "$before" "$after"

notes=$(mktemp)
trap 'rm -f "$notes"' EXIT

publish_release() {
  local tag=$1
  if gh release view "$tag" --repo "$repository" >/dev/null 2>&1; then
    echo "$tag is already published."
  else
    git for-each-ref --format='%(contents)' "refs/tags/$tag" |
      sed '/^CampusBridge-Dev-Head: /,$d' > "$notes"
    gh release create "$tag" --repo "$repository" --verify-tag \
      --title "CampusBridge ${tag#CampusBridge-}" --notes-file "$notes"
  fi

  if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
    printf 'tag=%s\n' "$tag" >> "$GITHUB_OUTPUT"
  fi
}

version=0
excluded=("$before")
tags=$(git tag --list 'CampusBridge-*')
while IFS= read -r tag; do
  if [[ "$tag" =~ ^CampusBridge-([1-9][0-9]*)\.0$ ]]; then
    major=${BASH_REMATCH[1]}
    if (( major > version )); then
      version=$major
    fi
  elif [[ ! "$tag" =~ ^CampusBridge-V[1-9][0-9]*$ ]]; then
    continue
  fi

  source=$(git for-each-ref --format='%(trailers:key=CampusBridge-Dev-Head,valueonly)' "refs/tags/$tag")
  [[ "$source" =~ ^[0-9a-f]{40}$ ]] || continue
  target=$(git rev-parse "$tag^{commit}")
  if [[ "$target" == "$after" ]]; then
    publish_release "$tag"
    exit 0
  fi
  # Keep earlier squash and rebase promotions out of the new notes, too.
  if git merge-base --is-ancestor "$target" "$before" && git cat-file -e "$source^{commit}" 2>/dev/null; then
    excluded+=("$source")
  fi
done <<< "$tags"

# A merged PR preserves the original dev head even when GitHub rewrites its commits.
merged_pr=$(gh api "repos/$repository/commits/$after/pulls" --paginate --jq \
  ".[] | select(.merged_at != null and .base.ref == \"main\" and .merge_commit_sha == \"$after\") |
    [.head.repo.full_name, .head.ref, .head.sha] | @tsv")
if [[ -n "$merged_pr" ]]; then
  read -r head_repository head_branch dev_head <<< "$merged_pr"
  if [[ "$head_repository" != "$repository" || "$head_branch" != dev ]]; then
    echo "Skipping a main pull request from $head_repository:$head_branch."
    exit 0
  fi
  if ! git cat-file -e "$dev_head^{commit}" 2>/dev/null; then
    git fetch --no-tags origin "$dev_head"
  fi
else
  # A direct promotion shares commit IDs with the published dev branch.
  git fetch --no-tags origin '+refs/heads/dev:refs/remotes/origin/dev'
  dev_head=
  if git merge-base --is-ancestor "$after" origin/dev; then
    dev_head=$after
  else
    read -r -a parents <<< "$(git show -s --format=%P "$after")"
    for parent in "${parents[@]:1}"; do
      if git merge-base --is-ancestor "$parent" origin/dev; then
        dev_head=$parent
        break
      fi
    done
  fi
  if [[ -z "$dev_head" ]]; then
    echo "Skipping a main push without a dev promotion."
    exit 0
  fi
fi

commits=$(git log --reverse --topo-order --format='- `%H` %s' "$dev_head" --not "${excluded[@]}")
if [[ -z "$commits" ]]; then
  echo "No new dev commits to release."
  exit 0
fi

tag="CampusBridge-$((version + 1)).0"
{
  if (( version == 0 )) && [[ -f docs/releases/1.0.md ]]; then
    cat docs/releases/1.0.md
    printf '\n'
  fi
  printf '## Commits promoted from dev to main\n\n%s\n\nCampusBridge-Dev-Head: %s\n' "$commits" "$dev_head"
} > "$notes"
git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
  tag --annotate --cleanup=verbatim --file "$notes" "$tag" "$after"
git push origin "refs/tags/$tag"
publish_release "$tag"
