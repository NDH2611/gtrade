#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../../"
echo '== MILA preflight =='
node -e 'const p=process.versions.node.split(".").map(Number); if(p[0]<22){throw new Error("Node.js 22+ recommended")}'
for project in backend frontend; do
 [[ -f "$project/package.json" ]] || { echo "Missing $project/package.json"; exit 1; }
 [[ -f "$project/package-lock.json" ]] || { echo "Missing $project/package-lock.json (npm ci requires lockfile)"; exit 1; }
 echo "$project scripts:"; PROJECT="$project" node -e 'const p=require("./"+process.env.PROJECT+"/package.json"); console.log(p.scripts)'
done
[[ -f frontend/src/app/sitemap.ts ]] || exit 1
[[ -f frontend/src/app/robots.ts ]] || exit 1
[[ -s /etc/mila/backend.env ]] || echo 'TODO: /etc/mila/backend.env'
[[ -s /etc/mila/frontend.env ]] || echo 'TODO: /etc/mila/frontend.env'
echo 'Review backend migration scripts and cookie/origin behavior before systemd start.'
