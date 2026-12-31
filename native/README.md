# OfficeSpace companion for macOS

OfficeSpace works offline. To bring live workers into the office, run the following from the project folder with Python 3.9+ and the standard Google Chrome profile directory.

```sh
python3 native/setup.py
```

Open `chrome://extensions`, enable **Developer mode**, select **Load unpacked** and choose the extracted OfficeSpace folder containing `manifest.json`. If already installed, click **Reload** on OfficeSpace. Open a new tab.

The installer copies a launcher and Python script to `~/Library/Application Support/OfficeSpace`. It registers [Chrome native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging) in `~/Library/Application Support/Google/Chrome/NativeMessagingHosts/com.officespace.agents.json`. Only extension ID `eggfmkjhlcpmcljeifnnkncidajhhcei` can connect. Chrome starts and stops the helper. No server, API key, Python packages or login items are required. Repeat the command after changing Python installations or updating the companion.

## What counts as work

The default setup leaves agent configuration untouched. The helper samples local activity about once per second and sends a snapshot at connection and whenever the worker list or activities change.

- Codex turn starts, completions and interruptions come from recent rollout files in `~/.codex/sessions`. Each live thread, including a child thread, has its own ID.
- Claude Code reports local process and busy status in `~/.claude/sessions`. The helper checks active sessions' recent tool events, nested subagents and workflow completion records under `~/.claude/projects`.
- The installer honors `CODEX_HOME` and `CLAUDE_CONFIG_DIR` if set in the shell at installation. Desktop or cloud conversations without these local records are invisible.
- The helper reads a bounded portion of recent files in memory, which can include prompts, code and tool results. It uses tool names and command patterns to estimate labels like reading or testing. Chrome receives only a hashed identifier, team, project folder basename, status and start time. No chat text, file contents, full paths or commands are sent. The helper makes no network requests.

This passive reader depends on local file formats. A different client version, disabled logging, delayed writes, or a process killed mid-turn can affect the count. Codex rollouts, child agents and hook events age out after 30 minutes without updates. A long silent operation may disappear until the next event. A Claude Code parent with a live process and busy status stays active even on a long turn.

## Optional lifecycle hooks

For tool notifications, permission requests and start/stop signals from clients offering official hooks, run

```sh
python3 native/setup.py --hooks
```

This also installs or updates the companion. It adds a command handler to `~/.codex/hooks.json` and `~/.claude/settings.json`, preserving unrelated JSON settings and hooks. Restart Claude Code. In Codex, review the installed commands in **Settings → Hooks** or `/hooks` and trust the OfficeSpace entries if you want to enable them. See [Codex hooks](https://developers.openai.com/codex/hooks/) and [Claude Code hooks](https://code.claude.com/docs/en/hooks). The passive reader continues to work alongside hooks. Both use the same worker IDs.

These optional commands run Python on supported events, even if Chrome is closed. They write only the last status per worker in the companion's private `events` directory. The companion cleans up entries older than a day while connected. A hook never grants permission or changes an agent's tool request.

## Diagnostics and removal

Inspect the current passive snapshot from the project directory using `python3 native/office_host.py --snapshot`. To inspect the installed helper with any hook signals included, run

```sh
"$HOME/Library/Application Support/OfficeSpace/officespace" --snapshot
```

If the snapshot has workers but Chrome does not, verify the extension ID, reload OfficeSpace and open another new tab. A custom Chrome user data directory requires its own native host registration. The automated tests use an isolated temporary home directory.

```sh
python3 -B -m unittest discover -s native -v
```

To uninstall the companion and remove its hook entries, run `python3 native/setup.py --uninstall`. Remove OfficeSpace separately in `chrome://extensions`.
