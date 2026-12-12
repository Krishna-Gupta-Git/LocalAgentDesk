# Local Agent Desk

Local Agent Desk is a Windows-oriented, browser-based interaction layer for the **Claude Code command-line interface (CLI)**. It provides a graphical workspace for submitting instructions, selecting project directories, attaching reference material, and reviewing files generated or modified by Claude Code.

Claude Code executes on the local machine. Local Agent Desk hosts the interface and forwards requests to a provider endpoint configured by the user, such as the local FreeLLMAPI desktop service.

> **Project status:** Independent prototype; not affiliated with, sponsored by, or endorsed by Anthropic. The application supplies neither API credentials nor model access. Availability, pricing, quotas, and acceptable-use conditions are determined exclusively by the selected provider.

## Contents

- [Capabilities](#capabilities)
- [Prerequisites](#prerequisites)
- [Installation and launch](#installation-and-launch)
- [Provider configuration](#provider-configuration)
- [Operating the interface](#operating-the-interface)
- [Workspace and permission model](#workspace-and-permission-model)
- [Troubleshooting](#troubleshooting)
- [Security and data handling](#security-and-data-handling)
- [Implementation notes](#implementation-notes)
- [Known constraints](#known-constraints)

## Capabilities

- Browser-based local conversation interface with streamed response rendering and execution-status updates.
- Automatic provisioning of a default workspace at `Documents\Local Agent Desk Workspace`.
- User-selectable project directories that become Claude Code's working directory.
- Attachment handling for supported text, source-code, PDF, and image formats. Uploaded files are copied into `.local-agent-desk\attachments` within the active workspace.
- Read-only planning as the default interaction mode, with an explicit per-turn control for permitting file-edit operations.
- Post-turn identification of created or modified files, including download links where available.
- In-memory handling of provider credentials; values are not persisted to application settings or logs.

## Prerequisites

- Windows 10 or Windows 11, 64-bit.
- [Node.js 20 or later](https://nodejs.org/).
- Claude Code installed and resolvable as `claude` from PowerShell.
- An API key and a provider endpoint compatible with Claude Code's request protocol.

Validate the command-line prerequisites in a newly opened PowerShell window:

```powershell
node --version
claude --version
```

Node.js must report version 20 or later, and the Claude Code command must return its version. If either executable is unavailable, complete its installation or correct the `PATH` configuration, then open a new PowerShell session.

## Installation and launch

1. Start the provider service. For the FreeLLMAPI desktop application, verify that its local API service is running. This prototype defaults to `http://127.0.0.1:31415`.
2. Execute `START.bat` from the Local Agent Desk directory.
3. Leave the resulting terminal window open. The Node.js server binds to the local machine and opens `http://127.0.0.1:4317` in the default browser.
4. If the provider-configuration dialog appears, complete the fields described below.
5. Submit a prompt in the default workspace, or select a project directory before beginning work.
6. To terminate the server, return to its terminal window and press **Ctrl+C**.

`START.bat` verifies that Node.js and Claude Code are available on `PATH`, then invokes `node server.js`. It does not install dependencies or provision either prerequisite. The application uses Node.js built-in modules and therefore does not require an `npm install` step.

## Provider configuration

Open **Provider settings**, or complete the initial connection dialog, and supply the following values:

1. **API base URL:** enter the precise endpoint supplied by the provider. The FreeLLMAPI desktop configuration defaults to `http://127.0.0.1:31415`.
2. **API key:** enter a credential issued by the provider. The interface masks the value and the server retains it in process memory rather than writing it to a configuration file.
3. **Model override (optional):** leave this field blank to defer model selection to the gateway. If specified, the model identifier must be recognized by the provider and compatible with Claude Code requests.
4. Select **Connect** to apply the configuration.

The configured endpoint must implement the API behavior expected by Claude Code. OpenAI-compatible APIs are not necessarily interchangeable with Anthropic-compatible endpoints. Consult the provider's current documentation for the required base URL, authentication scheme, supported model identifiers, and usage policies before configuring the application.

Configuration can also be supplied through environment variables. Start the application from a PowerShell process in which these values have already been set:

```powershell
Set-Location "C:\path\to\LocalAgentDesk"
.\START.bat
```

At startup, the server reads `ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN`, and `ANTHROPIC_MODEL` when present. Values entered through the interface are retained only for the lifetime of the server process. Never include credentials in shared terminal output, screenshots, source control, or support messages.

## Operating the interface

### Workspace selection

The application provisions `Documents\Local Agent Desk Workspace` as its default working directory. Use **Choose folder** to designate another project directory. Claude Code executes with the selected directory as its working directory; **Open selected folder** opens that location in Windows Explorer.

Select **New conversation** to initiate a fresh Claude Code session for the current workspace. Session identifiers reside in server memory and are discarded when the server exits.

### Prompt submission and attachments

Enter a request in the composer and select **Send prompt**. Use **Attach files** to include supported reference material. Each attachment must be smaller than 18 MB. The application copies each file into `.local-agent-desk\attachments` within the active workspace and includes the resulting path with the request.

Supported extensions include common text and source-code files, PDF, PNG, JPG/JPEG, and WebP. Effective interpretation depends on the selected model and provider; acceptance by the interface does not guarantee that a model can parse the content or modality.

### Review and modification

- With **Allow file edits for this turn** unchecked, Claude Code operates in plan mode for the current turn, suitable for inspection and planning.
- Enabling the control permits file-edit operations for that turn. Review the resulting workspace changes before relying on them.
- The chat displays detected file changes and provides download links where supported.
- Shell commands are not granted automatic approval by this interface. Tasks requiring interactive command approval should be performed in the Claude Code terminal.

## Workspace and permission model

The selected directory establishes Claude Code's working location; it does **not** constitute an operating-system security boundary. The CLI may be able to access other resources available to the current Windows account. Select a trusted workspace, use read-only mode for inspection, and examine proposed operations and resulting changes carefully.

## Troubleshooting

### `node` or `claude` is unavailable

Install Node.js 20 or later and Claude Code, then open a new PowerShell window and verify both commands with `node --version` and `claude --version`. `START.bat` requires both executables to be discoverable through `PATH`.

### The browser interface is inaccessible

Confirm that the server terminal remains open and displays its running address. Then navigate to `http://127.0.0.1:4317` manually. If another process occupies the default port, stop that process or configure a different `LOCAL_AGENT_DESK_PORT` before launch.

### Provider connection or authentication errors

- Verify that the provider service is running and reachable from this machine.
- Recheck the endpoint, credential, and optional model identifier against the provider's current documentation.
- Confirm that the endpoint implements the API behavior required by Claude Code. The FreeLLMAPI desktop default in this application is `http://127.0.0.1:31415`; other deployments may expose a different address.
- Inspect provider-side diagnostics for authentication failures, rate limits, quota exhaustion, or service interruptions.

### Requests are slow or produce no response

The interface reports when the Claude Code process starts and waits for the provider's response. Latency, model availability, rate limiting, or exhausted provider quota can delay or prevent completion. The process timeout is 15 minutes. Review the server terminal and provider status for additional diagnostic information.

### A folder or attachment cannot be accessed

Select a workspace before attaching files, verify that each extension is supported, and ensure each file is below 18 MB. Confirm that Windows permissions allow access to the selected directory. Attachments are copied into the workspace; their originals remain in place.

When requesting assistance, provide the relevant error text only after removing credentials, tokens, and confidential project content.

## Security and data handling

- The server binds to `127.0.0.1` and is intended for use on the local computer. It is not designed as a public-facing or multi-user service.
- Provider credentials are transmitted to the configured endpoint with requests. Use only endpoints operated by providers you trust.
- Credentials supplied through the interface remain in server process memory and are cleared when that process terminates. A value supplied through `ANTHROPIC_AUTH_TOKEN` is also loaded into memory at startup.
- Do not publish credentials, private source code, or sensitive paths in screenshots, logs, or repository content.

## Implementation notes

- Windows-specific prototype implemented with Node.js built-in modules; no third-party package installation is required.
- `START.bat` launches `node server.js` from the application directory.
- The server listens on `127.0.0.1:4317` by default. `LOCAL_AGENT_DESK_PORT` can override the port.
- The initial provider base URL is `http://127.0.0.1:31415`. Provider credentials and an optional model override may be supplied through the interface or startup environment.
- Claude Code is spawned as a child process with the selected workspace as its working directory. The application uses plan mode when file edits are disabled and an edit-accepting permission mode when the per-turn edit control is enabled.

## Known constraints

- The project is a local prototype; it does not currently provide a packaged installer or hosted deployment.
- Conversation session state is not restored after server termination.
- Model availability, token allocations, pricing, rate limits, and fair-use conditions are provider-dependent. No specific quota—including advertised multi-billion-token allocations—is guaranteed by this application.
- Operations requiring interactive terminal approval may not be completable through this browser interface.
