#!/usr/bin/env bash
# .claude/hooks/pre-commit-git.sh
# Symlinked or copied into .git/hooks/pre-commit by setup.
# Runs before every git commit. Blocks on secret detection or lint errors.

set -e

STAGED=$(git diff --cached --name-only --diff-filter=ACM)
if [ -z "$STAGED" ]; then
  exit 0
fi

echo "🔍 Pre-commit checks..."

# ---------- Secret scan ----------

# Block sensitive filenames outright
BLOCKED=$(echo "$STAGED" | grep -E '\.(env|key|pem|p12|pfx)$|credentials\.(json|yaml|yml)$|secrets\.(json|yaml|yml)$' \
  | grep -vE '\.env\.(example|sample|template)$' || true)
if [ -n "$BLOCKED" ]; then
  echo "❌ Sensitive files staged:"
  echo "$BLOCKED"
  echo "Add to .gitignore, then: git restore --staged <file>"
  exit 1
fi

# Skip example files and hook files themselves from content scan
SCAN_FILES=$(echo "$STAGED" | grep -vE '\.(example|sample|template)$|\.claude/hooks/' || true)

PATTERNS=(
  'AKIA[0-9A-Z]{16}'
  'sk-[A-Za-z0-9]{32,}'
  'sk-ant-[A-Za-z0-9-]{32,}'
  'AIza[0-9A-Za-z_-]{35}'
  'ghp_[A-Za-z0-9]{36}'
  'xox[baprs]-[0-9a-zA-Z-]{10,}'
  'BEGIN (RSA |OPENSSH |EC |DSA )?PRIVATE KEY'
  'postgres://[^:]+:[^@]+@'
  'mongodb(\+srv)?://[^:]+:[^@]+@'
)

if [ -n "$SCAN_FILES" ]; then
  FOUND=0
  for pattern in "${PATTERNS[@]}"; do
    MATCH=$(git diff --cached -U0 -- $SCAN_FILES \
      | grep -E '^\+[^+]' \
      | grep -vE '^\+\s*(#|//|<!--)' \
      | grep -E -e "$pattern" || true)
    if [ -n "$MATCH" ]; then
      echo "❌ Possible secret in staged changes: $pattern"
      echo "$MATCH" | head -3
      FOUND=1
    fi
  done
  [ $FOUND -eq 1 ] && exit 1
fi

# ---------- Lint (only if defined) ----------

if [ -f package.json ] && grep -q '"lint"' package.json; then
  npm run lint --silent 2>/dev/null || {
    echo "❌ Lint errors. Fix with: npm run lint -- --fix"
    exit 1
  }
fi

echo "✓ Pre-commit OK"
exit 0
