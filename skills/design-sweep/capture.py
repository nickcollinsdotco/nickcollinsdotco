"""PostToolUse hook: log design work in your repos to a private inbox, and keep a copy of each HTML prototype.

Collects only; it never judges what a design round is. The weekly sweep (SKILL.md) does that.
Reads the hook's JSON on stdin. Always exits 0 and prints nothing, so it can never block a session.

Inbox (local only, never committed): $DESIGN_INBOX or ~/design-inbox
  log.jsonl          one line per Write / Edit / Artifact publish in a watched repo
  html/<hash>.html   one copy per distinct version of an HTML file (options survive after the prototype is gone)
  Paper / Figma      design-tool edits made by an agent (MCP calls that change a file) are logged as repo "paper" / "figma"
                     with the file, page and node ids, so the sweep can screenshot the frames later
  watch.txt          extra folders outside any repo to log too (one path per line, ~ allowed), e.g. ~/nav-bakeoff
"""
import hashlib, json, os, re, subprocess, sys, time

INBOX = os.path.expanduser(os.environ.get("DESIGN_INBOX", "~/design-inbox"))
# GitHub owners whose repos count as design work, e.g. DESIGN_OWNERS="your-name/,some-client-org/".
# Unset: only folders listed in watch.txt are logged.
OWNERS = tuple(o.strip() for o in os.environ.get("DESIGN_OWNERS", "").split(",") if o.strip())
# Repos that are tooling, not design work, e.g. DESIGN_SKIP_REPOS="dotfiles,skills"
SKIP_REPOS = tuple(r.strip() for r in os.environ.get("DESIGN_SKIP_REPOS", "").split(",") if r.strip())
MAX_HTML = 5 * 1024 * 1024
DESIGN_TOOL = re.compile(r"^mcp__.*(paper|figma)", re.I)
WRITE_VERB = re.compile(r"write|create|update|set_|duplicate|delete|move|rename|arrange|import|generate|edit", re.I)


def git(folder, *args):
    try:
        r = subprocess.run(["git", "-C", folder, *args], capture_output=True, text=True, timeout=2)
        return r.stdout.strip() if r.returncode == 0 else ""
    except Exception:
        return ""


def repo_of(folder):
    """(repo name, branch, top folder) when the folder is in an allowed repo, else None."""
    while folder and not os.path.isdir(folder):
        folder = os.path.dirname(folder)
    if not folder:
        return None
    remote = git(folder, "remote", "get-url", "origin")
    if not OWNERS or not any(o in remote for o in OWNERS):
        return None
    name = remote.rstrip("/").split("/")[-1].removesuffix(".git")
    if name in SKIP_REPOS:
        return None
    return name, git(folder, "branch", "--show-current"), git(folder, "rev-parse", "--show-toplevel")


def watched(path):
    """("watch:<folder name>", "", folder) when the path is inside a folder listed in watch.txt, else None."""
    try:
        lines = open(os.path.join(INBOX, "watch.txt"), encoding="utf-8").read().splitlines()
    except OSError:
        return None
    for line in lines:
        w = os.path.realpath(os.path.expanduser(line.strip()))
        if line.strip() and not line.startswith("#") and (os.path.realpath(path) + os.sep).startswith(w + os.sep):
            return "watch:" + os.path.basename(w), "", w
    return None


def main():
    d = json.load(sys.stdin)
    tool, i = d.get("tool_name", ""), d.get("tool_input") or {}
    cwd = d.get("cwd") or os.getcwd()
    path = i.get("file_path") or ""
    url = ""
    if tool == "Artifact":
        if i.get("action") not in (None, "publish") or i.get("asset"):
            return
        resp = d.get("tool_response")
        text = resp if isinstance(resp, str) else json.dumps(resp or "")
        m = re.search(r"https://claude\.ai/(?:code/)?artifact/[A-Za-z0-9-]+", text)
        url = m.group(0) if m else i.get("url", "")
    elif DESIGN_TOOL.search(tool):
        if not WRITE_VERB.search(tool.split("__")[-1]):
            return  # reads, screenshots and listings are not work
        app = "paper" if "paper" in tool.lower() else "figma"
        ids = {k: v for k, v in i.items() if re.search(r"(file|page|node|artboard)(Id|Key|_id|_key)?s?$|^url$", k, re.I) and isinstance(v, (str, int, list))}
        rec = {"t": time.strftime("%Y-%m-%dT%H:%M:%S"), "session": d.get("session_id", ""), "tool": tool.split("__")[-1],
               "repo": app, "branch": "", "cwd": cwd, "file": json.dumps(ids, ensure_ascii=False)[:500]}
        os.makedirs(INBOX, exist_ok=True)
        with open(os.path.join(INBOX, "log.jsonl"), "a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        return
    elif tool not in ("Write", "Edit", "MultiEdit"):
        return
    # The file's own repo decides; a file outside any repo (a scratch folder) counts for the session's repo.
    repo = (repo_of(os.path.dirname(path)) if path else None) or (watched(path) if path else None) or repo_of(cwd) or watched(cwd)
    if not repo:
        return
    name, branch, top = repo
    rec = {"t": time.strftime("%Y-%m-%dT%H:%M:%S"), "session": d.get("session_id", ""), "tool": tool,
           "repo": name, "branch": branch, "cwd": cwd,
           "file": os.path.relpath(path, top) if path and top and path.startswith(top + os.sep) else path}
    if url:
        rec["url"] = url
    if path.lower().endswith((".html", ".htm")) and os.path.isfile(path) and os.path.getsize(path) <= MAX_HTML:
        data = open(path, "rb").read()
        h = hashlib.sha1(data).hexdigest()[:16]
        os.makedirs(os.path.join(INBOX, "html"), exist_ok=True)
        dest = os.path.join(INBOX, "html", h + ".html")
        if not os.path.exists(dest):
            open(dest, "wb").write(data)
        rec["copy"] = "html/" + h + ".html"
    os.makedirs(INBOX, exist_ok=True)
    with open(os.path.join(INBOX, "log.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")


try:
    main()
except Exception:
    pass
sys.exit(0)
