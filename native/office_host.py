"""OfficeSpace's local status reader, optional lifecycle hook, and Chrome host.

No network, external dependencies, chat history database or service process.
Only an opaque worker ID, team, directory basename, status and start time leave here.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import select
import struct
import sys
import tempfile
import time

ROOT = Path(__file__).resolve().parent
EVENTS = ROOT / "events"
EXTENSION = "eggfmkjhlcpmcljeifnnkncidajhhcei"
HOST = "com.officespace.agents"
TEAMS = ("codex", "claude")
MAX_AGE = 30 * 60 * 1000  # A missing terminal event must not leave permanent workers.
INVALID = (OSError, ValueError, KeyError, TypeError, AttributeError, RecursionError)
END = {"Stop", "SessionEnd", "Interrupt", "StopFailure", "SubagentStop"}
HOOKS = {"UserPromptSubmit", "PreToolUse", "PostToolUse", "PermissionRequest",
         "SubagentStart", "PostToolUseFailure"} | END


def now_ms():
    return time.time_ns() // 1_000_000


def read_json(path):
    try:
        data = json.loads(path.read_bytes())
        if isinstance(data, dict):
            return data
    except INVALID:
        pass
    return {}


def replace_file(path, data, mode=0o600):
    """Atomic replace for hook processes and setup."""
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as out:
        try:
            out.write(data)
            out.flush()
            os.chmod(out.name, mode)
            os.replace(out.name, path)
        finally:
            Path(out.name).unlink(missing_ok=True)


def worker_id(team, sid, child=""):
    # Codex SubagentStart.agent_id is the child's thread ID in its rollout.
    identity = (child or sid) if team == "codex" else f"{sid}/{child}"
    return team + "-" + hashlib.sha256(identity.encode()).hexdigest()[:24]


def project(cwd):
    return Path(cwd or "").name[:64] or "Local"


def activity(name, arguments):
    tool = str(name).lower()
    if any(t in tool for t in ("bash", "exec", "shell", "terminal")):
        if isinstance(arguments, dict):
            arguments = arguments.get("command") or arguments.get("cmd") or ""
        snippet = str(arguments)[:4096].lower()
        if re.search(r"\b(test|pytest|vitest|jest|pest|unittest|rspec|playwright)\b", snippet):
            return "testing"
        if re.search(r"\b(cat|rg|ls|grep|find|head|tail|sed|read)\b", snippet):
            return "reading"
        if re.search(r"\b(apply_patch|write|mkdir|touch)\b", snippet):
            return "coding"
        return "working"
    if any(t in tool for t in ("write", "edit", "patch")):
        return "coding"
    if any(t in tool for t in ("read", "view", "grep", "glob", "search", "fetch")):
        return "reading"
    if "askuser" in tool or "request_user" in tool:
        return "approval"
    return "working"


def hook(team, event):
    """An observer only. Never write the original hook payload or return decisions."""
    kind = event.get("hook_event_name")
    sid = event.get("session_id")
    if not sid or kind not in HOOKS:
        return
    child = event.get("agent_id") or ""
    if kind.startswith("Subagent") and not child:
        return
    key = worker_id(team, sid, child)
    path = EVENTS / (key + ".json")
    stamp = now_ms()
    previous = read_json(path)
    status = "thinking"
    if kind in END:
        status = None
    elif kind == "PermissionRequest":
        status = "approval"
    elif kind == "PreToolUse":
        status = activity(event.get("tool_name"), event.get("tool_input"))
    started = stamp
    if previous.get("activity") and kind not in ("UserPromptSubmit", "SubagentStart"):
        started = previous["since"]
    state = {"team": team, "id": key, "project": project(event.get("cwd")),
             "activity": status, "since": started, "updated": stamp}
    replace_file(path, json.dumps(state).encode())


def prune_events():
    # These files never contain transcripts. Remove old hook status entries
    # even if the session vanished without its normal cleanup event.
    for path in EVENTS.glob("*.json"):
        try:
            if (re.fullmatch(r"(codex|claude)-[a-f0-9]{24}", path.stem)
                    and path.stat().st_mtime < time.time() - 86400):
                path.unlink()
        except OSError:
            continue


def tail(file, limit):
    size = file.seek(0, os.SEEK_END)
    file.seek(max(0, size - limit))
    chunk = file.read(limit)
    if size > limit:
        chunk = chunk.partition(b"\n")[2]
    for line in reversed(chunk.splitlines()):
        try:
            data = json.loads(line)
            if isinstance(data, dict):
                yield data
        except INVALID:
            # The writer may still be appending its latest line.
            continue


def codex_turn(path, stamp):
    with path.open("rb") as file:
        header = json.loads(file.readline(1024 * 1024))
        if header.get("type") != "session_meta":
            return None
        meta = header["payload"]
        key = worker_id("codex", meta["id"])
        status = None
        started = stamp
        # Work backwards to the last turn boundary. Ignore any replayed parent
        # history before the latest start event in a subagent's rollout.
        for record in tail(file, 2 * 1024 * 1024):
            body = record.get("payload", {})
            kind = body.get("type")
            if record.get("type") == "event_msg":
                if kind in ("task_complete", "turn_aborted", "task_aborted"):
                    return key, None, 0, ""
                if kind == "task_started":
                    started = int(body.get("started_at") or stamp // 1000)
                    if started < 10**12:
                        started *= 1000
                    status = status or "thinking"
                    break
            if not status and record.get("type") == "response_item":
                if kind in ("function_call", "custom_tool_call"):
                    status = activity(body.get("name"), body.get("input") or body.get("arguments"))
                elif kind in ("function_call_output", "custom_tool_call_output", "reasoning"):
                    status = "thinking"
        return key, status, started, project(meta.get("cwd"))


def claude_turn(path):
    with path.open("rb") as file:
        for entry in tail(file, 256 * 1024):
            kind = entry.get("type")
            if kind == "assistant":
                msg = entry.get("message", {})
                if msg.get("stop_reason") in ("end_turn", "max_tokens", "stop_sequence", "refusal"):
                    return None
                for block in msg.get("content", []):
                    if isinstance(block, dict) and block.get("type") == "tool_use":
                        return activity(block.get("name"), block.get("input"))
                return "thinking"
            if kind in ("user", "api-request"):
                return "thinking"
    return "working"


def workflow_finished(path):
    # A workflow can terminate children without appending an end_turn to each.
    done, seen = set(), set()
    with path.open("rb") as file:
        for item in tail(file, 1024 * 1024):
            child = item.get("agentId")
            if child and child not in seen:
                if item.get("type") in ("result", "failed", "cancelled", "error"):
                    done.add(child)
                seen.add(child)
    return done


def running(pid):
    if not isinstance(pid, int) or pid <= 0:
        return False
    try:
        os.kill(pid, 0)
    except PermissionError:
        return True
    except (OSError, OverflowError):
        return False
    return True


class Monitor:
    def __init__(self, codex=None, claude=None, events=EVENTS):
        self.codex = codex or Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex")
        self.claude = claude or Path(os.environ.get("CLAUDE_CONFIG_DIR") or Path.home() / ".claude")
        self.events = events
        self.cache = {}
        self.previous = {}
        self.rollouts = set()
        self.reindex_at = 0

    def cached(self, path, stat, parse, *args):
        mark = (stat.st_mtime_ns, stat.st_size)
        if self.cache.get(path, (None,))[0] != mark:
            self.cache[path] = (mark, parse(path, *args))
        self.used.add(path)
        return self.cache[path][1]

    def collect_codex(self):
        # Codex also stores non-rollout files below every date directory.
        # Avoid walking the whole tree each second. Keep checking old paths
        # for resumed sessions and discover brand new rollouts on today's date.
        root = self.codex / "sessions"
        if time.monotonic() >= self.reindex_at:
            self.rollouts = set(root.rglob("rollout-*.jsonl"))
            self.reindex_at = time.monotonic() + 60
        else:
            for day in {time.strftime("%Y/%m/%d"), time.strftime("%Y/%m/%d", time.gmtime())}:
                self.rollouts.update((root / day).glob("rollout-*.jsonl"))
        for path in self.rollouts:
            try:
                stat = path.stat()
                stamp = stat.st_mtime_ns // 1_000_000
                if stamp < self.cutoff or path.is_symlink():
                    continue
                result = self.cached(path, stat, codex_turn, stamp)
                if result:
                    key, status, since, name = result
                    self.add(key, "codex", status, since, name, stamp)
            except INVALID:
                continue

    def collect_claude(self):
        for path in (self.claude / "sessions").glob("*.json"):
            try:
                meta = self.cached(path, path.stat(), read_json)
                sid = meta["sessionId"]
                if not re.fullmatch(r"[a-zA-Z0-9_-]+", sid) or not running(meta.get("pid")):
                    continue
                key = worker_id("claude", sid)
                name = project(meta.get("cwd"))
                since = int(meta.get("promptedAt") or meta.get("statusUpdatedAt") or now_ms())
                stamp = int(meta.get("statusUpdatedAt") or since)
                state = meta.get("status")
                if state not in ("busy", "working", "waiting", "waiting_for_permission"):
                    self.add(key, "claude", None, since, name, stamp)
                    if stamp < self.cutoff:
                        continue
                else:
                    status = "approval" if state.startswith("waiting") else "thinking"
                    if status == "thinking":
                        for transcript in (self.claude / "projects").glob(f"*/{sid}.jsonl"):
                            status = self.cached(transcript, transcript.stat(), claude_turn) or status
                            break
                    self.add(key, "claude", status, since, name, stamp)
                for folder in (self.claude / "projects").glob(f"*/{sid}/subagents"):
                    self.collect_children(folder, sid, name)
            except INVALID:
                continue

    def collect_children(self, folder, sid, name):
        for path in folder.rglob("agent-*.jsonl"):
            try:
                stat = path.stat()
                stamp = stat.st_mtime_ns // 1_000_000
                if stamp < self.cutoff or path.is_symlink():
                    continue
                child = path.stem[len("agent-"):]
                key = worker_id("claude", sid, child)
                journal = path.with_name("journal.jsonl")
                status = self.cached(path, stat, claude_turn)
                if journal.exists() and child in self.cached(journal, journal.stat(), workflow_finished):
                    status = None
                self.add(key, "claude", status, stamp, name, stamp)
            except INVALID:
                continue

    def add(self, key, team, status, since, name, stamp):
        self.marks[key] = stamp
        if status:
            self.agents[key] = {"id": key, "team": team, "activity": status,
                                "project": name, "since": min(self.previous.get(key, since), since)}
        else:
            self.agents.pop(key, None)

    def snapshot(self):
        self.agents, self.marks, self.used = {}, {}, set()
        self.cutoff = now_ms() - MAX_AGE
        self.collect_codex()
        self.collect_claude()
        for path in self.events.glob("*.json"):
            try:
                stat = path.stat()
                if stat.st_mtime_ns // 1_000_000 < self.cutoff:
                    continue
                event = self.cached(path, stat, read_json)
                key, stamp = event["id"], event["updated"]
                if stamp < self.cutoff or stamp < self.marks.get(key, 0):
                    continue
                self.add(key, event["team"], event["activity"], event["since"], event["project"], stamp)
            except INVALID:
                continue
        self.previous = {k: a["since"] for k, a in self.agents.items()}
        self.cache = {p: self.cache[p] for p in self.used}
        return {"type": "snapshot", "agents": sorted(self.agents.values(), key=lambda a: (a["since"], a["id"]))}


def serve():
    monitor = Monitor()
    previous = None
    cleanup_at = 0
    while True:
        if time.monotonic() >= cleanup_at:
            prune_events()
            cleanup_at = time.monotonic() + 3600
        snapshot = monitor.snapshot()
        if snapshot != previous:
            packet = json.dumps(snapshot, separators=(",", ":")).encode()
            sys.stdout.buffer.write(struct.pack("=I", len(packet)) + packet)
            sys.stdout.buffer.flush()
            previous = snapshot
        # Connection is one-way. Drain any messages, exit on Chrome port close.
        if select.select([sys.stdin], [], [], 1.0)[0]:
            if not os.read(sys.stdin.fileno(), 65536):
                break


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--hook" and sys.argv[2] in TEAMS:
        try:
            hook(sys.argv[2], json.load(sys.stdin))
        except INVALID:
            pass  # Observation must never interfere with the agent.
    elif sys.argv[1:] == ["--snapshot"]:
        print(json.dumps(Monitor().snapshot(), indent=2))
    elif sys.argv[1:2] == [f"chrome-extension://{EXTENSION}/"]:
        try:
            serve()
        except BrokenPipeError:
            pass
    else:
        sys.exit("Use --snapshot for the local diagnostic.")
