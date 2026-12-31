"""Run with python3 -B -m unittest discover -s native. Uses only temporary homes."""
import base64
import hashlib
import json
import os
from pathlib import Path
import select
import shlex
import struct
import subprocess
import sys
import tempfile
import time
import unittest

import office_host as host


def write(path, value, append=False):
    path.parent.mkdir(exist_ok=True, parents=True)
    with path.open("a" if append else "w") as stream:
        stream.write(json.dumps(value) + "\n")


def codex_event(path, kind, **props):
    write(path, {"type": "event_msg", "payload": {"type": kind, **props}}, True)


class Bridge(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory(prefix="office space ")
        self.addCleanup(folder.cleanup)
        self.home = Path(folder.name)
        self.env = dict(os.environ, HOME=str(self.home))
        for key in ("CODEX_HOME", "CLAUDE_CONFIG_DIR"):
            self.env.pop(key, None)
        self.support = self.home / "Library" / "Application Support"
        self.manifest = self.support / "Google/Chrome/NativeMessagingHosts/com.officespace.agents.json"
        self.launcher = self.support / "OfficeSpace/officespace"
        self.claude = self.home / ".claude"
        self.codex = self.home / ".codex"
        self.monitor = host.Monitor(self.codex, self.claude, self.support / "OfficeSpace/events")

    def setup_command(self, *args, check=True):
        return subprocess.run([sys.executable, "-B", str(host.ROOT / "setup.py"), *args],
                              capture_output=True, env=self.env, check=check)

    def hook(self, team, kind, sid="main", **props):
        config = self.codex / "hooks.json" if team == "codex" else self.claude / "settings.json"
        cmd = host.read_json(config)["hooks"][kind][-1]["hooks"][0]["command"]
        event = dict(session_id=sid, cwd="/secret/Project", hook_event_name=kind,
                     prompt="DO NOT STORE", **props)
        result = subprocess.run(shlex.split(cmd), input=json.dumps(event), capture_output=True,
                                env=self.env, check=True, text=True)
        self.assertEqual("", result.stdout + result.stderr)

    def rollout(self, sid="main"):
        path = self.codex / "sessions" / time.strftime("%Y/%m/%d") / f"rollout-{sid}.jsonl"
        write(path, {"type": "session_meta", "payload": {"id": sid, "cwd": "/secret/Project"}})
        codex_event(path, "task_started", started_at=host.now_ms() // 1000)
        return path

    def agents(self):
        return self.monitor.snapshot()["agents"]

    def test_codex(self):
        path = self.rollout()
        self.assertEqual("thinking", self.agents()[0]["activity"])
        write(path, {"type": "response_item", "payload": {"type": "custom_tool_call",
                                                          "name": "apply_patch"}}, True)
        self.assertEqual("coding", self.agents()[0]["activity"])
        with path.open("ab") as stream:
            stream.write(b'{"type":"event_msg","payload":')
        self.assertEqual(1, len(self.agents()))
        with path.open("ab") as stream:
            stream.write(b'{"type":"task_complete"}}\n')
        self.assertEqual([], self.agents())
        codex_event(path, "task_started")
        self.assertEqual(1, len(self.agents()))
        codex_event(path, "turn_aborted")
        self.assertEqual([], self.agents())
        codex_event(path, "task_started")
        os.utime(path, (0, 0))
        self.assertEqual([], self.agents())

    def test_claude(self):
        path = self.claude / "sessions/123.json"
        root = self.claude / "projects/example"
        workflow = root / "main/subagents/workflows/wf_a"
        state = dict(pid=os.getpid(), sessionId="main", cwd="/secret/Project",
                     status="busy", statusUpdatedAt=host.now_ms())
        write(path, state)
        write(root / "main.jsonl", {"type": "assistant", "message": {"content": [
            {"type": "tool_use", "name": "Bash", "input": {"command": "npm test"}}]}})
        write(workflow / "agent-child.jsonl", {"type": "api-request"})
        self.assertCountEqual(["testing", "thinking"], [a["activity"] for a in self.agents()])
        write(workflow / "journal.jsonl", {"type": "result", "agentId": "child"})
        self.assertEqual(["testing"], [a["activity"] for a in self.agents()])
        write(path, dict(state, status="idle"))
        self.assertEqual([], self.agents())
        write(path, dict(state, pid=-1))
        self.assertEqual([], self.agents())

    def test_overflow_sessions_keep_their_identity(self):
        paths = [self.rollout(f"worker-{index}") for index in range(13)]
        sessions = []
        for index in range(12):
            path = self.claude / f"sessions/{index}.json"
            write(path, {"pid": os.getpid(), "sessionId": f"worker-{index}",
                         "status": "busy", "statusUpdatedAt": host.now_ms()})
            sessions.append(path)
        initial = {a["id"] for a in self.agents()}
        self.assertEqual(25, len(initial))
        for path in paths[9:]:
            codex_event(path, "task_complete")
        for path in sessions[10:]:
            write(path, dict(host.read_json(path), status="idle"))
        active = {a["id"] for a in self.agents()}
        self.assertLess(active, initial)
        self.assertEqual(19, len(active))
        resumed = host.Monitor(self.codex, self.claude, self.monitor.events)
        self.assertEqual(active, {a["id"] for a in resumed.snapshot()["agents"]})

    def test_hooks_and_deduplication(self):
        self.setup_command("--hooks")
        self.rollout()
        self.hook("codex", "UserPromptSubmit")
        self.hook("codex", "SubagentStart", agent_id="child")
        self.rollout("child")
        self.hook("claude", "UserPromptSubmit")
        self.hook("claude", "PermissionRequest")
        self.assertEqual(3, len(self.agents()))
        self.assertIn("approval", [a["activity"] for a in self.agents()])
        for path in self.monitor.events.glob("*.json"):
            data = path.read_text()
            self.assertNotIn("DO NOT STORE", data)
            self.assertNotIn("secret", data)
            self.assertNotIn("main", data)
        self.hook("codex", "SubagentStop", agent_id="child")
        self.hook("codex", "Interrupt")
        self.hook("claude", "Stop")
        self.assertEqual([], self.agents())

    def test_preserve_existing_config(self):
        path = self.claude / "settings.json"
        unrelated = {"other": {"hello": 1}, "hooks": {"Stop": [
            {"hooks": [{"type": "command", "command": "echo hello"}]}]}}
        write(path, unrelated)
        data = path.read_bytes()
        self.setup_command()
        self.assertEqual(data, path.read_bytes())
        self.setup_command("--hooks")
        self.setup_command("--hooks")
        self.assertEqual(2, len(host.read_json(path)["hooks"]["Stop"]))
        self.setup_command("--uninstall")
        self.assertEqual(unrelated, host.read_json(path))
        self.assertFalse(self.manifest.exists())
        self.assertFalse(self.launcher.exists())

    def test_invalid_config_left_intact(self):
        self.claude.mkdir()
        path = self.claude / "settings.json"
        path.write_text("invalid")
        self.assertNotEqual(0, self.setup_command("--hooks", check=False).returncode)
        self.assertFalse((self.codex / "hooks.json").exists())
        self.assertEqual("invalid", path.read_text())

    def test_connection(self):
        def read(stream):
            self.assertTrue(select.select([stream], [], [], 5)[0], "native message timeout")
            length, = struct.unpack("=I", stream.read(4))
            return json.loads(stream.read(length))
        self.setup_command()
        extension = host.read_json(host.ROOT.parent / "extension/manifest.json")
        public_key = base64.b64decode(extension["key"])
        actual_id = "".join(chr(97 + int(n, 16)) for n in hashlib.sha256(public_key).hexdigest()[:32])
        origin = f"chrome-extension://{actual_id}/"
        registration = host.read_json(self.manifest)
        self.assertEqual([origin], registration["allowed_origins"])
        self.assertEqual("com.officespace.agents", registration["name"])
        with subprocess.Popen([registration["path"], origin], stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE, env=self.env) as process:
            try:
                self.assertEqual({"type": "snapshot", "agents": []}, read(process.stdout))
                path = self.rollout()
                self.assertEqual("codex", read(process.stdout)["agents"][0]["team"])
                codex_event(path, "task_complete")
                self.assertEqual([], read(process.stdout)["agents"])
                process.stdin.close()
                self.assertEqual(0, process.wait(timeout=2))
            finally:
                if process.poll() is None:
                    process.kill()
