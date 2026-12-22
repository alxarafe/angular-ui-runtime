#!/usr/bin/env bash
set -euo pipefail
source_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
repo="$work/repo"
mkdir -p "$repo/bin" "$repo/docs/qa" "$work/input"
cp "$source_root/bin/consumer-kit" "$repo/bin/"
git -C "$repo" init -q
git -C "$repo" config user.name 'Consumer kit fixture'
git -C "$repo" config user.email 'fixture@example.invalid'
printf 'Fixture\n' > "$repo/README.md"
report="$repo/docs/qa/aur-release-090-001c.md"
final="$repo/docs/qa/aur-release-090-final-distribution.md"
for name in aur ui-runtime ui-theme-default ui-theme-alternative ui-theme-cyberpunk ui-theme-vintage ui-theme-high-contrast; do
  archive="$work/input/alxarafe-$name-0.9.0-beta.1.tgz"
  printf 'fixture %s\n' "$name" > "$archive"
  hash="$(sha256sum "$archive" | cut -d' ' -f1)"
  printf '| `@alxarafe/%s` | `%s` |\n' "$name" "$hash" >> "$report"
done
commit() { git -C "$repo" add .; git -C "$repo" commit -qm fixture; }
kit() { bash "$repo/bin/consumer-kit" "$work/input" "$work/$1" "${@:2}"; }
reject() {
  if kit "$@"; then echo "Unexpected success: $*" >&2; exit 1; fi
  [[ ! -e "$work/$1" ]]
}
commit
kit legacy
kit explicit-c5 c5
diff -r "$work/legacy" "$work/explicit-c5"
reject absent final
reject unknown invalid
cp "$report" "$final"
reject uncommitted final
commit
kit accepted final
[[ "$(cat "$work/accepted/DISTRIBUTION-AUTHORITY")" == docs/qa/aur-release-090-final-distribution.md ]]
(cd "$work/accepted" && sha256sum --check KIT-SHA256SUMS)
cat "$report" >> "$final"
commit
reject ambiguous final
cp "$report" "$final"
sed -i '1d' "$final"
commit
reject missing final
cp "$report" "$final"
commit
facades="$repo/docs/qa/aur-release-090-facades-distribution.md"
reject absent-facades facades
cp "$report" "$facades"
archive="$work/input/alxarafe-aur-minimal-0.9.0-beta.1.tgz"
printf 'fixture aur-minimal\n' > "$archive"
hash="$(sha256sum "$archive" | cut -d' ' -f1)"
printf '| `@alxarafe/aur-minimal` | `%s` |\n' "$hash" >> "$facades"
reject uncommitted-facades facades
commit
kit accepted-facades facades
[[ "$(wc -l < "$work/accepted-facades/SHA256SUMS")" == 8 ]]
[[ "$(cat "$work/accepted-facades/DISTRIBUTION-AUTHORITY")" == docs/qa/aur-release-090-facades-distribution.md ]]
(cd "$work/accepted-facades" && sha256sum --check KIT-SHA256SUMS)
printf 'tampered minimal\n' >> "$archive"
reject tampered-minimal facades
printf 'tampered\n' >> "$work/input/alxarafe-aur-0.9.0-beta.1.tgz"
reject tampered final
reject historical-tampered c5
printf 'Consumer kit authority checks passed.\n'
