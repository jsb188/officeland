#!/usr/bin/env python3
"""Install or remove OfficeSpace's per-user macOS companion."""
import argparse
import json
import os
from pathlib import Path
import shlex
import sys

sys.dont_write_bytecode = True
from office_host import EXTENSION, HOST, HOOKS, ROOT, TEAMS, replace_file


def settings_change(path, team, launcher, remove):
    """Edit only the hook groups owned by this install, retaining unrelated settings."""
    if path.is_symlink():
        raise ValueError(f"Refusing to replace a symbolic link at {path}")
    original = json.loads(path.read_bytes()) if path.exists() else {}
    if not isinstance(original, dict) or not isinstance(original.get("hooks", {}), dict):
        raise ValueError(f"Unexpected settings format at {path}")
    settings = dict(original)
    hooks = dict(settings.get("hooks", {}))
    command = f"{shlex.quote(str(launcher))} --hook {team}"
    group = {"hooks": [{"type": "command", "command": command, "timeout": 3}]}
    for event in sorted(HOOKS):
        if team == "codex" and event in ("PostToolUseFailure", "StopFailure"):
            continue
        if team == "claude" and event == "Interrupt":
            continue
        groups = hooks.get(event, [])
        if not isinstance(groups, list):
            raise ValueError(f"Unexpected {event} hook format at {path}")
        if remove:
            if group in groups:
                remaining = [entry for entry in groups if entry != group]
                if remaining:
                    hooks[event] = remaining
                else:
                    hooks.pop(event)
        elif group not in groups:
            hooks[event] = groups + [group]
    if hooks:
        settings["hooks"] = hooks
    else:
        settings.pop("hooks", None)
    if settings != original:
        return (json.dumps(settings, indent=2, ensure_ascii=False) + "\n").encode()
    return None


def setup(uninstall, hooks):
    home = Path.home()
    support = home / "Library" / "Application Support"
    app = support / "OfficeSpace"
    manifest = support / "Google" / "Chrome" / "NativeMessagingHosts" / (HOST + ".json")
    launcher = app / "officespace"
    script = app / "office_host.py"
    owner = app / "hooks.json"
    config = {
        "codex": Path(os.environ.get("CODEX_HOME") or home / ".codex").absolute(),
        "claude": Path(os.environ.get("CLAUDE_CONFIG_DIR") or home / ".claude").absolute(),
    }
    if manifest.exists() and json.loads(manifest.read_bytes()).get("path") != str(launcher):
        raise ValueError(f"Another host already owns {manifest}")
    if app.is_symlink() or manifest.is_symlink():
        raise ValueError("Unexpected symbolic link in the installation paths.")
    # Preflight both files before changing either. A passive install never edits
    # the agent configs. Remember the exact config locations for later removal.
    owned = json.loads(owner.read_bytes()) if owner.exists() else {}
    targets = {"codex": str(config["codex"] / "hooks.json"),
               "claude": str(config["claude"] / "settings.json")}
    if owned and targets != owned and not uninstall:
        raise ValueError("Config directories changed. Uninstall this copy first.")
    pending = {}
    if uninstall or hooks:
        for team, filename in (owned or ({} if uninstall else targets)).items():
            path = Path(filename)
            data = settings_change(path, team, launcher, uninstall)
            if data is not None:
                pending[path] = data
    if uninstall:
        for path, data in pending.items():
            replace_file(path, data)
        for path in [manifest, launcher, script, owner]:
            path.unlink(missing_ok=True)
        events = app / "events"
        for path in events.glob("*.json"):
            if path.name.startswith(tuple(t + "-" for t in TEAMS)):
                path.unlink()
        for path in [events, app]:
            if path.exists() and not any(path.iterdir()):
                path.rmdir()
        print("OfficeSpace companion removed. Remove the extension in chrome://extensions.")
        return
    replace_file(script, (ROOT / "office_host.py").read_bytes())
    shell = "\n".join([
        "#!/bin/sh",
        f"export CODEX_HOME={shlex.quote(str(config['codex']))}",
        f"export CLAUDE_CONFIG_DIR={shlex.quote(str(config['claude']))}",
        f'exec {shlex.quote(sys.executable)} -I -S {shlex.quote(str(script))} "$@"',
        "",
    ])
    replace_file(launcher, shell.encode(), 0o700)
    registration = {
        "name": HOST,
        "description": "OfficeSpace local agent activity",
        "type": "stdio",
        "path": str(launcher),
        "allowed_origins": [f"chrome-extension://{EXTENSION}/"],
    }
    replace_file(manifest, json.dumps(registration, indent=2).encode())
    if hooks:
        replace_file(owner, json.dumps(targets).encode())
        for path, data in pending.items():
            replace_file(path, data)
        print("Hooks added. Restart Claude Code. Review and trust OfficeSpace in Codex /hooks or Settings > Hooks.")
    print(f"Companion installed in {app}. Load or reload OfficeSpace in chrome://extensions.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    options = parser.add_mutually_exclusive_group()
    options.add_argument("--hooks", action="store_true", help="also add official Claude Code and Codex lifecycle hooks")
    options.add_argument("--uninstall", action="store_true", help="remove the companion and any OfficeSpace hooks")
    args = parser.parse_args()
    try:
        setup(args.uninstall, args.hooks)
    except (ValueError, OSError) as exc:
        sys.exit(f"Setup failed: {exc}")
