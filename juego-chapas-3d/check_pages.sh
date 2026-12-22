#!/usr/bin/env bash
# Diagnostico temporal: estado del repo remoto y de GitHub Pages
cd /mnt/c/Users/chuchivic/.cline/data/workspaces/chat/juego-chapas-3d || exit 1

echo "=== auth ==="
gh auth status 2>&1

echo "=== repo ==="
gh repo view chuchivic/juego-chapas-3d --json name,visibility,defaultBranchRef,pushedAt,url 2>&1

echo "=== remote main ==="
git ls-remote origin main 2>&1

echo "=== pages ==="
gh api repos/chuchivic/juego-chapas-3d/pages 2>&1

echo "=== pages build latest ==="
gh api repos/chuchivic/juego-chapas-3d/pages/builds/latest 2>&1

echo "=== pages builds ==="
gh api "repos/chuchivic/juego-chapas-3d/pages/builds?per_page=5" 2>&1

echo "=== workflow runs ==="
gh run list --repo chuchivic/juego-chapas-3d --limit 5 2>&1

echo "=== http ==="
curl -sS -o /dev/null -w 'root: HTTP %{http_code} size=%{size_download} type=%{content_type}\n' https://chuchivic.github.io/juego-chapas-3d/ 2>&1
curl -sS -o /dev/null -w 'styles: HTTP %{http_code} size=%{size_download} type=%{content_type}\n' https://chuchivic.github.io/juego-chapas-3d/styles.css 2>&1
