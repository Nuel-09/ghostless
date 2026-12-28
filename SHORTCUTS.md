# Ghostless Keyboard Shortcuts

## Window Controls

| Shortcut | Action |
|----------|--------|
| `Ctrl+Alt+C` | Toggle window visibility (show/hide) |
| `Ctrl+Shift+P` | Cycle content protection level (off → basic → full) |
| `Ctrl+Shift+T` | Toggle click-through mode (mouse passes through the window) |

## AI Interaction

| Shortcut | Action |
|----------|--------|
| `Enter` | Send prompt |
| `Ctrl+Shift+X` | Stop current AI request |

## Conversation

| Shortcut | Action |
|----------|--------|
| Clear button | Clear display and conversation history |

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
