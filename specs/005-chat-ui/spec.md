# 005 — Assistant chat (UI only)

## Goal
Add the user interface of an AI assistant chat to the mobile app. **No real AI is connected**: replies are pre-written examples, and the app says so. The goal is to have the screens, interactions and code structure ready so a real agent can replace the demo later.

## User stories
- As a user I can open the assistant from any main screen with a floating button.
- As a user I can tap a suggested question to fill the message box.
- As a user I can send a message and see the assistant answer.
- As a user I always know this is a demo, not a real AI.

## Requirements
- R1: A floating button labelled "Open AI assistant" appears on the five main tabs, and not on the login screen or the workout detail screen.
- R2: The button opens a modal chat screen titled "Kinevo Assistant" with a close action.
- R3: The chat starts with a welcome message from the assistant.
- R4: A visible banner states that it is a demo assistant and that replies are pre-written.
- R5: Three quick actions are shown: "Design a 30-minute workout for today", "How can I improve recovery this week?", "Give me a high-protein dinner idea". Tapping one fills the message box (it does not send).
- R6: Sending a message appends it, shows a "typing" indicator, then appends the assistant reply after a short delay.
- R7: Empty or whitespace-only messages cannot be sent; sending is blocked while a reply is pending.
- R8: The demo reply is chosen by simple keyword matching (workout, recovery, nutrition, stats) with rotating fallback replies otherwise.
- R9: The conversation lives in memory only: it survives closing and reopening the chat, and is cleared on logout.
- R10: The reply logic sits behind a `ChatProvider` interface (`reply(prompt) => Promise<string>`) so a real implementation can replace the demo without touching the UI.
- R11: Accessibility: labelled controls, live region for new status, 44 pt minimum touch targets.
- R12: All text is in English. No backend changes.

## Acceptance criteria
- AC1: Unit tests cover keyword matching for each quick action, the rotating fallbacks and the configurable delay.
- AC2: End-to-end: sign up → open the assistant → banner visible → tap a quick action → Send → the user message and a matching reply appear.
- AC3: End-to-end: the floating button is absent on the login screen.
- AC4: Type-check, unit tests and web export succeed in CI.

## Out of scope
A real LLM or backend endpoint, persistence of conversations, streaming, attachments, voice.
