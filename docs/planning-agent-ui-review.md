# Planning Agent

The live SARA tab uses the v2 conversation API for messages, contextual
revisions, clarification and explicit confirmation. The server's reply, draft,
conflicts, item selection and saved activities drive the UI. A message never
creates an activity by itself. The fixture flow remains available only as a
development preview.

The conversation list displays titles and update times and can load more
conversations. Search covers loaded titles only. Opening a conversation restores
the messages, current draft and saved results provided by the server. A warning
appears at the current 101-message limit because newer messages may be missing.
V1 conversations are not migrated to v2.

Photos, PDFs and voice use the existing extraction endpoints. Users review and
edit the extracted text before sending it as an ordinary message; the attachment
is not associated with the v2 turn. Reviewed text must fit the 500-character
message limit. The app never silently trims it.

Each v2 message or confirmation has a unique turn ID. The app stores the exact
unresolved request in device-secure storage before sending and reuses it on
retry. A confirmation does not display a saved activity until the server
returns one. Stale, expired, malformed, disabled and conflicting results do not
produce local success. Conflict options are advisory and saving with overlap is
not supported.

See the [v2 backend handoff](planning-agent-v2-backend-handoff.md) for missing
history, search, list metadata and reviewed-attachment contracts. Live provider,
backend and native media behavior require a dedicated test account and device.
