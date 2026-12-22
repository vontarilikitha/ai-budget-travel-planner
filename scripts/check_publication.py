"""Heuristic Git file and secret scan; not a proof of absence of secrets."""
import subprocess,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
files=subprocess.check_output(["git","ls-files","-z"],cwd=ROOT).decode().split("\0")
bad=[]
for f in filter(None,files):
    p=ROOT/f
    if any(part in {"node_modules","dist","__pycache__",".venv","work"} for part in p.relative_to(ROOT).parts):bad.append(f)
    if (p.name.startswith(".env") and p.name!=".env.example") or p.suffix in {".sqlite",".sqlite3",".db",".key",".pem",".zip"}:bad.append(f)
    if p.suffix in {".py",".md",".js",".jsx",".json",".yml",".txt",".example"} and p.name!="check_publication.py":
        text=p.read_text(errors="replace")
        if re.search(r"-----BEGIN (?:RSA |EC )?PRIVATE KEY-----|SharedAccessKey=|\bAKIA[A-Z0-9]{16}\b|\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}",text):bad.append(f)
        if p.name==".env.example" and re.search(r"^OPENAI_API_KEY=[ \t]*[^ \t\r\n]",text,re.M):bad.append(f)
if bad:raise SystemExit("Inspect files before publishing:\n"+"\n".join(sorted(set(bad))))
print("Publication scan passed. Confirm all screenshots use fictional data.")
