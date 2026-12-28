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
| `CLUEELESS_AI_API_KEY` | API key for OpenRouter (`sk-or-...`) or Claude (`sk-ant-...`) — provider is auto-detected from the key prefix | — |
| `CLUEELESS_AI_MODEL` | Model identifier (e.g. `openrouter/free`, `claude-sonnet-4-20250514`) | `openrouter/free` |
| `CLUEELESS_AI_BASE_URL` | Custom OpenRouter-compatible endpoint | `https://openrouter.ai/api/v1/chat/completions` |
| `CLUELESS_OLLAMA_MODEL` | Local Ollama model name | `llama3` |
