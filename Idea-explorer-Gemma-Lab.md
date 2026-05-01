# Gemma Lab — Project Documentation

> A local-first PWA hacker workbench for exploring Google Gemma's capabilities via Ollama.

---

## Overview

Gemma Lab is a Progressive Web App (PWA) built with React and Vite that provides a rich, multi-section interface for experimenting with Gemma (and other Ollama-compatible) language models running entirely on your local machine. There is no backend server, no cloud API, and no data leaving your machine — all inference happens through Ollama on `localhost`.

The app is installable as a standalone desktop application via the browser's "Install" prompt and supports file uploads across all major file types including images (for vision models), PDFs, audio, code, and plain text.

---

## Architecture

```
artifacts/idea-explorer/          # React + Vite PWA artifact
├── src/
│   ├── App.tsx                   # Root router + providers
│   ├── main.tsx                  # Entry point
│   ├── pages/
│   │   ├── home.tsx              # Dashboard
│   │   ├── chat.tsx              # Free Chat (streaming)
│   │   ├── explore.tsx           # Capability Explorer
│   │   ├── compare.tsx           # Prompt Comparator
│   │   ├── code.tsx              # Code Studio
│   │   └── settings.tsx          # Settings + connection config
│   ├── components/
│   │   ├── layout.tsx            # Sidebar nav + connection badge
│   │   ├── file-upload.tsx       # File chip UI + drag-and-drop
│   │   └── page-transition.tsx   # Framer Motion page transitions
│   ├── hooks/
│   │   ├── use-ollama.ts         # Streaming Ollama API client
│   │   └── use-files.ts          # File attachment state + helpers
│   └── lib/
│       ├── store.tsx             # Global state (settings, sessions, connection)
│       └── file-processor.ts    # File reading, PDF extraction, image base64
└── vite.config.ts                # Vite + PWA plugin config
```

### Key design decisions

- **Frontend-only**: No Express server or API routes. All Ollama calls are made directly from the browser via `fetch` to `http://localhost:11434`.
- **Streaming**: All inference uses Ollama's `/api/chat` with `stream: true`, parsed line-by-line as NDJSON.
- **Persistent state**: Settings and session history are stored in `localStorage` and survive page reloads.
- **PWA**: Installable via `vite-plugin-pwa` with Workbox service worker. Theme color `#00cccc`, background `#09090b`.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript |
| Build tool | Vite 7 |
| Routing | Wouter |
| Styling | Tailwind CSS v4 |
| UI components | shadcn/ui (Radix UI primitives) |
| Animations | Framer Motion |
| PDF parsing | pdfjs-dist |
| PWA | vite-plugin-pwa + Workbox |
| State | React Context + localStorage |
| Notifications | Sonner |
| Theme | next-themes (dark mode default) |

---

## Pages

### Dashboard (`/`)
- Connection status indicator (green = Ollama online, red = offline)
- Navigation cards for all four main sections
- Recent session history showing the last 5 saved conversations

### Free Chat (`/chat`)
- Multi-turn conversation with configurable system prompt
- Real-time streaming output with animated cursor
- File attachment: images, PDFs, code files, audio, and plain text are all accepted
- Images are passed as base64 to the `images` field of the Ollama chat API (requires a vision model)
- Non-image files are prepended as text context to the user message
- Vision notice appears automatically when an image is attached, with instructions for pulling a compatible model
- Stop button cancels mid-stream responses
- Sessions saved to history on first exchange

### Capability Explorer (`/explore`)
- 16 pre-built capability cards, each with an editable prompt and live streaming output:
  - Text Completion, Summarization, Rewriting / Tone Shift
  - Sentiment Analysis, Translation
  - Step-by-step Reasoning, Math Solving, Logic Puzzles, Q&A
  - Code Generation, Code Explanation
  - Story Writing, Persona / Roleplay, Brainstorming, Poetry
  - JSON Generation
- File context can be shared across all cards via a single file upload at the top
- Each card runs its own independent Ollama call

### Prompt Comparator (`/compare`)
- Side-by-side A/B view — runs the same prompt with two different configurations simultaneously
- Each column has its own temperature slider and system prompt
- Useful for comparing creative vs deterministic outputs, or different instructions
- File context applies to both columns

### Code Studio (`/code`)
- Language selector: Python, JavaScript, TypeScript, Rust, Go, Java, C++, HTML/CSS
- Five action modes: Generate, Explain, Debug, Convert (between languages), Optimize
- Code editor textarea — auto-populated when a code file is attached
- Output panel with one-click copy button
- Sessions saved to history

### Settings (`/settings`)
- **Ollama Base URL**: configurable (default `http://localhost:11434`)
- **Test button**: makes a live fetch to `/api/tags` and shows a success or error toast with specific CORS guidance if the request fails
- **Model Name**: any model pulled via `ollama pull` (e.g. `gemma:2b`, `gemma3:4b`, `llava`)
- **Temperature**: 0–2 slider (default 0.7)
- **Max Tokens**: integer input (default 2048)
- **Default System Prompt**: applied globally unless overridden per-page
- **CORS notice**: automatically shown when the app is accessed from a non-localhost URL, with copy-paste setup commands
- **Danger Zone**: clears all session history from localStorage

---

## File Upload System

### Supported types and how they are processed

| Type | Detection | Processing |
|------|-----------|-----------|
| Images (jpg, png, gif, webp, etc.) | `image/*` MIME type | Read as Data URL; raw base64 extracted and sent in Ollama `images` field |
| PDFs | `application/pdf` / `.pdf` | Text extracted page-by-page via pdfjs-dist; prepended as text context |
| Audio (mp3, wav, ogg, m4a, etc.) | MIME or extension | Object URL created for in-app mini player; noted in context (transcription not supported) |
| Code files | Extension list (js, ts, py, go, rs, etc.) | Read as text; auto-loaded into Code Studio editor |
| Data files | json, csv, xml, html, css, svg | Read as text; prepended as context |
| Plain text | Fallback | Read as text; prepended as context |

### Vision pipeline

1. Image is read via `FileReader.readAsDataURL`
2. The data URL is stored for thumbnail display
3. The base64 portion (after the `data:image/...;base64,` prefix) is extracted and stored separately
4. On send, base64 strings are collected from all attached images and placed in the `images` array of the Ollama chat message
5. Non-image files are still appended as text context in the `content` field

---

## Ollama Integration

### API calls

All requests go to `{baseUrl}/api/chat` (default `http://localhost:11434/api/chat`).

Request shape:
```json
{
  "model": "gemma3:4b",
  "messages": [
    { "role": "system", "content": "You are a helpful AI assistant." },
    { "role": "user", "content": "Describe this image.", "images": ["<base64>"] }
  ],
  "stream": true,
  "options": {
    "temperature": 0.7,
    "num_predict": 2048
  }
}
```

The response is consumed as a streaming NDJSON body, with each line parsed for `data.message.content` tokens.

### Connection monitoring

The store polls `{baseUrl}/api/tags` every 10 seconds to update the connection badge. The sidebar always reflects the current state.

---

## CORS Setup (required when accessing from a remote URL)

When the app is served from a non-localhost domain (e.g. a Replit `.replit.dev` URL), the browser enforces CORS and Ollama will reject requests from that origin by default.

**Option A — run from Terminal each time:**
```bash
OLLAMA_ORIGINS="*" ollama serve
```

**Option B — set permanently on macOS:**
```bash
launchctl setenv OLLAMA_ORIGINS "*"
# Then quit and relaunch Ollama from the menu bar
```

**Option C — access from localhost directly:**  
Install the app as a PWA and open `http://localhost:<port>` in your browser — no CORS issue applies.

The Settings page detects the non-local origin automatically and shows these instructions with one-click copy buttons.

---

## PWA Installation

The app meets the PWA installability criteria:

- Web App Manifest with name, icons, theme color, and `display: standalone`
- Service Worker registered via Workbox (auto-update strategy)
- Google Fonts cached with CacheFirst strategy (1-year TTL)
- Offline shell loads; Ollama calls fail gracefully with error states when the daemon is unreachable

To install: open the app in Chrome or Safari on macOS → click the install icon in the address bar (or use browser menu → "Install Gemma Lab").

---

## Recommended Models

| Model | Size | Capabilities | Pull command |
|-------|------|-------------|--------------|
| `gemma:2b` | ~1.5 GB | Text only — fast | `ollama pull gemma:2b` |
| `gemma3:4b` | ~3 GB | Text + vision | `ollama pull gemma3:4b` |
| `gemma3:1b` | ~0.8 GB | Text + vision (lightest) | `ollama pull gemma3:1b` |
| `llava` | ~4 GB | Text + vision | `ollama pull llava` |

For pure text tasks (Capability Explorer, Prompt Comparator, Code Studio), `gemma:2b` is fastest. For image analysis and handwriting recognition, use `gemma3:4b` or `llava`.

---

## Local Development

The app runs as a Vite dev server. In the Replit environment it is started automatically via a configured workflow:

```bash
pnpm --filter @workspace/idea-explorer run dev
```

The `PORT` and `BASE_PATH` environment variables are injected by the workflow. The app binds to `0.0.0.0` and allows all hosts to support Replit's proxy iframe.

To type-check:
```bash
pnpm --filter @workspace/idea-explorer run typecheck
```

---

## Known Limitations

- **Audio transcription**: Audio files can be attached and played back in the app, but their content is not transcribed or sent to the model. A note is shown in context.
- **CORS**: Accessing the hosted version requires Ollama to be started with `OLLAMA_ORIGINS="*"`.
- **Vision**: Only models with multimodal support (gemma3, llava) can process images. Text-only models will respond that they cannot see the image.
- **Abort**: The stop button halts the UI update loop but does not send an abort signal to Ollama. The model continues generating server-side until the connection is dropped.
- **Session history**: Stored in `localStorage` — cleared if browser data is wiped. No export or sync functionality.
