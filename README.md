# Local Agent Desk

Local Agent Desk is a lightweight Windows chat interface for the **Claude Code CLI**. It lets you send prompts, choose a project folder, attach files, and review files Claude Code creates or changes—all from a browser tab on your own computer.

Claude Code does the work locally. Local Agent Desk provides the chat interface and sends requests through a provider endpoint that you configure, such as the local FreeLLMAPI desktop app.

> This is an independent prototype. It is not made, sponsored, or endorsed by Anthropic. It does not include API keys or provide free model usage. Your provider controls access, pricing, quotas, and terms.

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Connect a provider](#connect-a-provider)
- [Use the app](#use-the-app)
- [Permissions and file safety](#permissions-and-file-safety)
- [Troubleshooting](#troubleshooting)
- [Privacy and security](#privacy-and-security)
- [Technical details](#technical-details)
- [Limitations](#limitations)

## Features

- Local browser chat with streamed responses and status updates.
- A default workspace, created automatically at `Documents\Local Agent Desk Workspace`.
- A folder picker for choosing an existing project folder.
- File attachments for common text, code, PDF, and image formats. Files are copied to `.local-agent-desk\attachments` within the selected workspace.
- Read-only planning by default, with a per-turn option to allow file edits.
- A list of files created or changed during a turn, with download links.
- Provider credentials kept in the running app process memory rather than written to app settings or logs.

## Requirements

- Windows 10 or 11, 64-bit.
- [Node.js 20 or newer](https://nodejs.org/).
- Claude Code installed and available as `claude` in PowerShell.
- A provider endpoint compatible with Claude Code and a provider API key.

Check the first two command-line requirements in a **new PowerShell window**:

```powershell
node --version
claude --version
```

The Node version must be 20 or higher, and the Claude Code command must print its version. If either command is not recognized, install or repair that prerequisite, then open a new PowerShell window.

## Quick start

1. Start your provider first. For the FreeLLMAPI desktop app, open it and confirm its local service is running. Local Agent Desk uses `http://127.0.0.1:31415` as its default provider address.
2. Double-click `START.bat` in this folder.
3. Keep the terminal window open. The app starts a local server and opens `http://127.0.0.1:4317` in your browser.
4. If the **Connect your provider** window appears, configure the connection using the steps below.
5. Type a prompt and select **Send prompt**. You can start in the default workspace or choose a project folder first.
6. To stop the app, press **Ctrl+C** in the server window.

`START.bat` checks that Node.js and Claude Code are available before starting the server. It does not install either one.

## Connect a provider

In **Provider settings** (or the initial connection window), enter:

1. **API base URL:** use the exact base URL provided by your gateway. For FreeLLMAPI desktop, the app's default is `http://127.0.0.1:31415`.
2. **API key:** enter your own key from the provider. The app masks it in the field and does not save it to a file.
3. **Model override (optional):** leave this blank to let your gateway choose its default. If you enter a model, use an identifier that your provider supports for Claude Code requests.
4. Select **Connect**.

The provider must expose an API compatible with the Claude Code interface. Do not assume that any OpenAI-compatible URL or model name will work. Check the provider's current documentation for its Claude Code or Anthropic-compatible endpoint, authentication format, model identifiers, and usage limits.

If your provider uses environment variables, you can launch the app from a PowerShell window where those variables are already set. For example, set them in your own terminal without sharing the key in chat or screenshots, then run:

```powershell
Set-Location "C:\path\to\LocalAgentDesk"
.\START.bat
```

The app reads `ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN`, and `ANTHROPIC_MODEL` when it starts. Values entered in the app are held in memory until the app stops.

## Use the app

### Choose where Claude Code works

The default workspace is `Documents\Local Agent Desk Workspace`. Use **Choose folder** to select an existing project folder. Claude Code runs with that folder as its working directory. Use **Open selected folder** to open it in Windows Explorer.

Start a **New conversation** to begin a fresh Claude Code session for the selected workspace. Session state is kept only while the app server is running.

### Send prompts and attach files

Type a request in the message box and select **Send prompt**. Use **Attach files** to include supported files; each file must be smaller than 18 MB. Attachments are copied into the workspace's `.local-agent-desk\attachments` folder, and their paths are provided to Claude Code with your prompt.

Supported file types include text and code files, PDF, PNG, JPG/JPEG, and WebP. The model/provider must support the content you attach; attaching a file does not guarantee that every model can read every format.

### Review changes

- Keep **Allow file edits for this turn** unchecked when you only want Claude Code to inspect, explain, or plan.
- Check it only when you want Claude Code to be allowed to make file edits during that turn. The app accepts file-edit tool calls for that turn.
- Review the files in your workspace after the response. The chat also lists changed files and provides download links where available.

Shell commands are not automatically approved by this app. If the task needs interactive terminal approval, use Claude Code directly in a terminal.

## Permissions and file safety

The chosen folder tells Claude Code where to work; it is **not** a strict Windows security sandbox. Claude Code may be able to access other locations permitted to your Windows account. Choose a project folder you trust, keep edits off while planning, and inspect the requested actions and resulting changes.

## Troubleshooting

### `node` or `claude` is not recognized

Install Node.js 20 or newer and Claude Code, then open a new PowerShell window and run `node --version` and `claude --version`. `START.bat` needs both commands to be available on `PATH`.

### The browser page does not open

Check that the black server window is still running, then open `http://127.0.0.1:4317` manually. If the default port is already in use, close the other app using it or set a different `LOCAL_AGENT_DESK_PORT` before starting the app.

### Provider connection or authentication fails

- Make sure the provider app/service is running.
- Check the base URL, API key, and optional model name against the provider's current instructions.
- Confirm the endpoint supports the Claude Code API format. The FreeLLMAPI desktop default shown in this app is `http://127.0.0.1:31415`; a different FreeLLMAPI deployment may use another address.
- Check the provider dashboard or logs for quota, rate-limit, or service errors.

### Claude Code starts but gives no answer or takes a long time

The app reports when Claude Code starts and waits for the provider response. Slow responses, unavailable models, rate limits, or exhausted provider quota can delay or prevent an answer. Requests have a 15-minute process timeout. Check the server window and provider status for an error.

### An attachment or folder cannot be used

Choose a workspace first, confirm the file type is supported, and keep each attachment below 18 MB. Check that Windows allows access to the selected folder. Attachments are copied into the workspace rather than removed from their original location.

When asking for help, share the visible error text and remove API keys, tokens, and private project content first.

## Privacy and security

- The server binds to `127.0.0.1`, so it is intended for use from this computer, not as a public website or multi-user service.
- Your provider key is sent to the configured endpoint with requests. Connect only to a provider URL you trust.
- Keys entered through the app are kept in memory and cleared when the app stops. If the app is started with `ANTHROPIC_AUTH_TOKEN` in its environment, that value is also loaded into memory.
- Do not share screenshots or logs that show keys, tokens, or private code.

## Technical details

- Windows-only prototype; built-in Node.js modules are used, so there is no `npm install` step.
- `START.bat` runs `node server.js` from the app folder.
- The local server defaults to `127.0.0.1:4317`. Set `LOCAL_AGENT_DESK_PORT` to use another port.
- The default provider settings are `http://127.0.0.1:31415`, with the key and optional model supplied by the user or environment variables.
- Claude Code runs as a child process in the selected workspace. The app uses plan mode when edits are off and edit-accepting mode for a turn when the edit option is checked.

## Limitations

- This is a local prototype, not a packaged desktop installer or hosted service.
- Conversation sessions are not restored after the server exits.
- Available models, token amounts, rate limits, prices, and fair-use policies depend on the provider. The app does not promise any specific token quota, including advertised multi-billion-token amounts.
- Some Claude Code actions require interactive terminal permissions that this browser interface does not provide.
