# clueeless

Minimal Electron overlay that stays always on top, includes Share Guard
and content protection toggles, and now adds a prompt-based AI assistant
panel inside the overlay.

aint no way i am paying 12 dollars for cluely so i built this

## Quick start

```bash
npm install
npm start
```

## Desktop shortcut (Windows)

You can create a **Clueeless** desktop icon by running the [PowerShell setup script](powershell.md) once from the project folder. The script installs the dependencies, builds the app, and creates the shortcut, so you can launch the app without opening a terminal.

- **Desktop icon:** double-click **Clueeless** to open the app, and double-click it again to close it.
- **Keyboard shortcut:** press **Ctrl+Alt+C** to open the app, even when the project isn't open. Press **Ctrl+Alt+C** again to close it.

Rerun the setup script after updating the app or moving the project folder.

## AI config

By default the assistant talks to [OpenRouter](https://openrouter.ai) — **one API
key works with any model** (OpenAI, Anthropic, Google, Llama, Mistral, ...), so you
don't have to run your own AI server. Just set two env vars:

Required:

- `CLUEELESS_AI_API_KEY` - your API key. An `sk-ant-...` key talks to Claude
  directly; anything else (e.g. `sk-or-...`) uses OpenRouter. The provider is
  auto-detected from the prefix.

Optional:

- `CLUEELESS_AI_MODEL` - the model id. If omitted, a sensible default is used for
  the detected provider (Claude → `claude-sonnet-5-6`, OpenRouter → `openai/gpt-4o-mini`,
  Ollama → `llama3`). Override with any id, e.g. `claude-sonnet-5-6`,
  `anthropic/claude-3.5-sonnet`, `openai/gpt-4o-mini`. The active model is shown in the app header.

- `CLUEELESS_AI_ENDPOINT` - override the endpoint (defaults to OpenRouter; point it
  at any OpenAI-compatible `/v1/chat/completions` URL — OpenAI, Groq, Together, etc.).
- `CLUEELESS_AI_PROVIDER` - `openai-compatible` (default) or `ollama` for a local server.
- `CLUEELESS_AI_SYSTEM` - system prompt.
- `CLUEELESS_AI_TIMEOUT_MS` - request timeout in ms (default 30000).

Notes:

- The default (`openai-compatible`) uses the `/v1/chat/completions` payload and reads
  `choices[0].message.content` — so any OpenAI-compatible provider works, not just OpenRouter.
- `ollama` uses the `/api/generate` endpoint and expects a JSON response with `response`.

## Assistant features

- **Streaming answers** rendered as Markdown, with a bigger, scrollable answer area.
- **Conversation memory** within a session (cleared with the Clear button or `Ctrl+Shift+L`).
- **Stop button** / `Ctrl+Shift+X` to cancel a slow response.
- **Copy** the answer, or **Save** it as a note. Saved notes live in a `notes.json`
  file in the app's per-user data folder (`app.getPath("userData")`). Open the
  **Notes** panel to copy or delete them.
- **Screenshot** (`Ctrl+Shift+S`) captures your primary screen and attaches it to
  your next question. **Read screen** (`Ctrl+Shift+R`) captures the screen and asks
  the model to transcribe the text (a lightweight OCR, no extra engine bundled).
  Both need a **vision-capable model** (e.g. `openai/gpt-4o`,
  `anthropic/claude-3.5-sonnet`, `google/gemini-flash-1.5`). The overlay hides
  itself during capture so it never appears in the shot.
- **Resizable** expanded window — drag any edge; the size is remembered for the session.
- **Claude direct**: if `CLUEELESS_AI_API_KEY` is an `sk-ant-...` key, the app talks
  to the Anthropic API directly. Otherwise OpenRouter stays the default.

See [SHORTCUTS.md](SHORTCUTS.md) for the full keyboard reference.

## Screen-capture protection

`setContentProtection` is **best-effort and OS-dependent — it is not guaranteed invisibility.**
There is no API on any platform that guarantees a window is hidden from all capture.
The app detects what your platform can actually deliver and reports it in the
"Capture Shield" row, fails loudly when protection can't be applied, and logs the
support level to the console on startup.

What the levels mean:

- **SUPPORTED** (`full`) — window is excluded from the captured frame.
  - Windows 10 build 19041+ (version 2004) via `WDA_EXCLUDEFROMCAPTURE`.
  - macOS via `NSWindowSharingNone`.
- **WEAK** (`weak`) — older Windows only blanks the window during capture
  (`WDA_MONITOR`). Upgrade to build 19041+ for true exclusion.
- **UNSUPPORTED** (`none`) — e.g. Linux. The overlay **will** appear in captures.

Even at SUPPORTED level, this does **not** stop:

- a phone or second camera pointed at the screen,
- a hardware HDMI/capture card (it grabs the signal after the GPU),
- some capture paths that bypass the OS compositor, or
- kernel-level / whole-display proctoring software, which may also flag the mere
  presence of an unknown process.

## Notes

- Main process lives in `src/main.ts`, renderer in `src/renderer`, and preload in `src/preload.ts`.
- Hotkeys: Ctrl+Shift+H hide/show, Ctrl+Shift+P toggle protection, Ctrl+Shift+A toggle auto-hide.
- The desktop shortcut's Ctrl+Alt+C opens the app when it is closed and quits it when it is already running. Launching the app again by any other means, such as double-clicking the desktop icon, also quits the running instance.
