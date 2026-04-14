# claw-tunnel

A local proxy that accepts OpenAI-compatible chat completion requests and forwards them to Claude via Claude Code. No API key required — uses your existing Claude Code authentication.

## Prerequisites

- [Node.js](https://nodejs.org) v20+
- [Claude Code](https://claude.ai/code) installed and authenticated (`claude` must be available in your PATH)

## Install

```bash
git clone <repo-url>
cd claw-tunnel
npm install
```

## Usage

Start the server:

```bash
node bin/claw-tunnel.mjs claude
```

By default it listens on `http://localhost:10240`. Use `--port` to change:

```bash
node bin/claw-tunnel.mjs claude --port 8080
```

## Querying

```bash
curl --location 'http://localhost:10240/chat/completions' \
  --header 'Content-Type: application/json' \
  --data '{
    "model": "claude",
    "messages": [
      {"role": "system", "content": "You are a helpful assistant."},
      {"role": "user", "content": "Hello!"}
    ],
    "max_tokens": 1024
  }'
```

The response is OpenAI-compatible chat completions format.
