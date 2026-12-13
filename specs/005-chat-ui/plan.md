# 005 — Plan

## Structure
```
mobile/src/
  chat/
    provider.ts        ChatProvider interface, demo implementation, QUICK_ACTIONS (unit-tested)
    ChatContext.tsx    in-memory conversation state, send/reset, cleared on logout
  components/
    ChatFab.tsx        floating "AI" button (rendered by the tabs layout)
  app/
    chat.tsx           modal screen
```

## Design
- `ChatProvider` is the seam for the future: the UI only calls `reply(prompt)`. A later `ApiChatProvider` would call a backend endpoint.
- `ChatContext` holds messages in memory. A counter-based epoch invalidates pending replies when the conversation is reset (logout), so a late reply never appears in the next user's chat.
- The demo provider takes `delayMs` (default 900 ms) so tests run instantly.
- The FAB is rendered by `(tabs)/_layout.tsx`, which makes it appear on the five tabs only. `chat` is registered in the root stack inside the signed-in guard with modal presentation.
- The message list is a `FlatList` that scrolls to the end when content grows; quick actions are shown above the input.

## Testing
Jest for the provider; Playwright for the user flow and for the button's absence on the login screen.
