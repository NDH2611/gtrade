#!/usr/bin/env python3
"""Fail closed on obvious unsafe example production settings."""
import os,re,sys
from pathlib import Path
root=Path(__file__).resolve().parents[2]
errors=[]
for name in ("backend", "frontend"):
 p=Path("/etc/mila")/f"{name}.env"
 if not p.exists():errors.append(f"Missing {p}");continue
 content=p.read_text()
 if "example.com" in content or "REPLACE_WITH" in content:errors.append(f"Unconfigured placeholder in {p}")
 if name=="backend":
  for k in ("DATABASE_URL", "JWT_SECRET", "FRONTEND_URLS"):
   if not re.search(rf"(?m)^{k}=.+",content):errors.append(f"Missing {k} in {p}")
 if name=="frontend":
  for k in ("SITE_URL", "NEXT_PUBLIC_API_URL", "API_INTERNAL_URL"):
   if not re.search(rf"(?m)^{k}=.+",content):errors.append(f"Missing {k} in {p}")
 if name=="frontend" and not re.search(r"(?m)^SITE_URL=https://",content): errors.append("SITE_URL must use https")
if errors:
 print("NOT READY:\n" + "\n".join("- " + x for x in errors))
 sys.exit(1)
print("No obvious placeholders; still review credentials, DB migrations, CSRF, upload persistence and DNS.")
