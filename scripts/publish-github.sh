#!/bin/bash
#
# Đẩy mã nguồn Hanzi Master lên GitHub.
#
# Dùng:
#   REPO_URL=https://github.com/<tai-khoan>/<repo>.git GITHUB_TOKEN=ghp_xxx \
#     bash scripts/publish-github.sh
#
# Token: github.com/settings/tokens -> Generate new token (classic) -> scope "repo".
# Token KHÔNG được lưu vào .git/config: script dùng http.extraheader cho 1 lần push.
set -euo pipefail

REPO_URL="${REPO_URL:-}"
TOKEN="${GITHUB_TOKEN:-}"
BRANCH="${BRANCH:-main}"

if [ -z "$REPO_URL" ] || [ -z "$TOKEN" ]; then
  echo "Thieu REPO_URL hoac GITHUB_TOKEN."
  exit 1
fi

cd "$(dirname "$0")/.."

# Ten tai khoan GitHub (tu token).
LOGIN="$(curl -s -H "Authorization: token $TOKEN" https://api.github.com/user \
  | python3 -c 'import sys,json; d=json.load(sys.stdin); print(d.get("login",""))' 2>/dev/null || true)"
if [ -z "$LOGIN" ]; then
  echo "Token khong hop le hoac khong doc duoc ten tai khoan."
  exit 1
fi
echo "Dang day len $LOGIN / $REPO_URL (nhánh $BRANCH)"

# Remote luon la URL sach (khong chua token).
git remote remove origin 2>/dev/null || true
git remote add origin "$REPO_URL"

# Basic auth qua header: token khong xuat hien trong .git/config hay trong log.
AUTH="$(printf "%s:%s" "$LOGIN" "$TOKEN" | base64 | tr -d "\n")"
git -c "http.extraheader=AUTHORIZATION: basic $AUTH" push -u origin "HEAD:refs/heads/$BRANCH"
echo "Xong. Repo: $REPO_URL"