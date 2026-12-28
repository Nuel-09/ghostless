# Ghostless Keyboard Shortcuts

## Window Controls

| Shortcut | Action |
|----------|--------|
| `Ctrl+Alt+C` | Toggle window visibility (desktop shortcut) |
| `Ctrl+Shift+H` | Collapse to / expand from the small nub |
| `Ctrl+Shift+P` | Toggle content protection |
| `Ctrl+Shift+A` | Toggle auto-hide when a screen-share app is detected |
| `Ctrl+Shift+T` | Toggle click-through mode (mouse passes through the window) |
| `Ctrl+Shift+Q` | Quit the entire app instantly (from anywhere) |

The expanded window is **resizable** — drag any edge. It remembers the size for
the rest of the session.

## AI Interaction

| Shortcut | Action |
|----------|--------|
| `Enter` | Send prompt |
| `Shift+Enter` | New line in the prompt |
| `Ctrl+Shift+X` | Stop the current AI request |
| Retry button | Re-run the last request after an error (no retyping) |

## Screen & Notes

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+S` | Capture a screenshot and attach it to your next question |
| `Ctrl+Shift+R` | Read the text on your screen (capture + transcribe) |
| Screenshot button | Same as `Ctrl+Shift+S` |
| Read screen button | Same as `Ctrl+Shift+R` |
| Save button | Save the current answer as a note |
| Notes button | View / copy / delete saved notes |

Screenshot and Read screen need a **vision-capable model** (e.g. `openai/gpt-4o`,
`anthropic/claude-3.5-sonnet`, a Gemini vision model). Saved notes live in a
`notes.json` file in the app's per-user data folder.

## Conversation

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+L` | Clear conversation history |
| Clear button | Clear the display and conversation history |

## System Tray

Right-click the tray icon for:

- **Show / Hide** — toggle the overlay window
- **Toggle Protection** — cycle through protection levels
- **Toggle Click-Through** — enable/disable mouse pass-through
- **Quit** — close the application

## Content Protection Levels

| Level | What it does |
|-------|-------------|
| Off | No protection — window is visible in screenshots and recordings |
| Basic | `setContentProtection(true)` — window content appears black in screen captures |
| Full | Basic protection + Share Guard (auto-hides when Zoom, Teams, Discord, Meet, Slack huddles, or OBS are detected) |

## Environment Variables

Set these in a `.env` file in the project root:

| Variable | Description | Default |
|----------|-------------|---------|
| `GHOSTLESS_AI_API_KEY` | API key for OpenRouter (`sk-or-...`) or Claude (`sk-ant-...`) — provider is auto-detected from the key prefix | — |
| `GHOSTLESS_AI_MODEL` | Model identifier (e.g. `openai/gpt-4o-mini`, `claude-sonnet-5-6`) | per-provider default |
| `GHOSTLESS_AI_PROVIDER` | `openai-compatible` (default), `anthropic`, or `ollama` | auto-detect |
| `GHOSTLESS_AI_ENDPOINT` | Custom OpenAI-compatible endpoint | OpenRouter `/chat/completions` |
| `GHOSTLESS_AI_SYSTEM` | Extra prompt instructions (added to the concise default) | — |
| `GHOSTLESS_AI_TIMEOUT_MS` | Request timeout in ms | `30000` |

Everything above can also be set from the in-app **Settings** panel (⚙), which
takes precedence. The legacy `CLUEELESS_AI_*` names still work as a fallback.
