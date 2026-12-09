# Planning Agent UI review

Phase 1 implements the nine states on `figcraft://node/14308` and the rest of
**09 · Planning Agent Flow**, using local fixtures only. API implementation is
paused until UI approval.

## Open the preview

In a development build, open the **SARA** tab and long-press **Asisten SARA**.
The same long-press menu is available on the chat title. Choose any of the nine
scenarios; choosing a scenario intentionally resets the local preview.

## Review paths

- **Landing / clarification:** choose a prompt, edit it, send, then select a time.
  The composer is anchored above the tab bar and the keyboard, outside the
  scrolling content.
- **Draft / revision:** change the time, reminder, or notes. Confirm using either
  the card button, quick reply, or `Oke` in the composer.
- **Saved:** confirmation stays inline, with a toast and a link to Activities.
  Preview saves do not add activities to that list.
- **Photo:** use a sample photo/document; select or deselect drafts before saving.
  Adding an attachment during an existing draft keeps the earlier draft.
- **Voice:** stop the simulated microphone, edit the transcript, then send it.
- **Conflict:** choose an alternative time or save the displayed time anyway.
- **Recovery:** retry the retained message or open the existing manual editor.
- **Cancellation:** cancel an attachment or exit dialog and verify text/drafts
  remain. Returning from the manual editor also retains the conversation.

## Limits

No Planning Agent requests, uploads, microphone access, or real saves are made.
Typed messages advance deterministic fixture states; they are not interpreted by
AI. The manual fallback opens the existing Activity editor, whose normal save
behavior is unchanged. Preview conversations live in screen memory and are lost
on confirmed exit, scenario reset, or app restart. Release builds keep the
unfinished planner disabled.

Check small screens, keyboard behavior, English/Indonesian copy, and both themes
before approving Phase 2. Automated tests cover local interactions, navigation,
typography, English selection labels, and dark semantic colors; they do not prove
pixel-perfect rendering on every device.
