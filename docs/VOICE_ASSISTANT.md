# NEXUS AI Voice Assistant

## Current capabilities

The workspace composer supports:

- Speech-to-text through the Chromium Web Speech recognition interface when the runtime and speech service support it.
- Language selection for English (US), Bangla (Bangladesh), and English (India).
- Optional text-to-speech for assistant responses.
- A stop-speaking control.
- Manual transcript review before sending (the default).
- Optional auto-send to the currently selected provider.

## How to use it

1. Start NEXUS AI and select a workspace folder if you intend to use an agent provider.
2. Connect a provider in Settings.
3. Select Claude or GPT for voice conversation, or Codex / Antigravity for the provider's available workspace workflow.
4. Choose a recognition language in the composer.
5. Select **Speak command**, grant microphone permission if Windows asks, and speak normally.
6. Review the transcript and press **Send**. You may enable **Auto-send voice** to send final recognized speech without the extra click.
7. Keep **Speak replies** enabled to hear supported responses. Use the speaker-stop control to interrupt speech.

## Privacy and safety

- Microphone permission is granted only to NEXUS AI's trusted top-level renderer. Other Electron permissions are not enabled by this voice feature.
- The app does not save raw microphone recordings.
- Chromium's speech recognition implementation may use an online speech service. Availability and processing depend on the Electron/Windows runtime and network connection; do not assume audio processing is fully offline.
- A recognized transcript is sent to the selected AI provider only after **Send** is pressed or **Auto-send voice** is enabled.
- Voice input is a hands-free input method, not an unrestricted Windows command executor. The request is handled by the selected provider and inherits that provider's existing sandbox and workspace restrictions.
- Codex remains configured in read-only sandbox mode. Antigravity remains launched with its sandbox flag. Voice input does not bypass those restrictions.
- Review any proposed action before allowing an agent to change files, install software, send messages, or affect external accounts.

## Current limitations

- Speech recognition support varies by Electron/Chromium build, Windows configuration, language, and speech service availability.
- Bangla recognition or spoken output depends on the installed/runtime-supported speech services and voices.
- A small allowlist of local phrases can open Notepad, Calculator, File Explorer, VS Code, Edge, Chrome, Downloads, or the selected workspace; it can also open a website, run a Google search, and tell the local time. Prefix shortcuts with “NEXUS” or “Hey NEXUS” if desired.
- The app does not clone a user's voice, identify a speaker biometrically, or learn a custom voice profile.
- This release does not provide unrestricted app launching, arbitrary shell execution, global hotword detection, or continuous background listening. Local desktop actions are limited to the explicit allowlist implemented in the Electron main process.
- If recognition is unavailable, use the existing text composer.

## Next engineering steps

A broader desktop operator can be added as a separate, permissioned tool layer: start with a small allowlist (for example, open Notepad, Calculator, or a user-approved website), then add scoped file operations inside the selected workspace. Risky actions should always require a clear confirmation in the app; do not map free-form speech directly to arbitrary shell commands.
