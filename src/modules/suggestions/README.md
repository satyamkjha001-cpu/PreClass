# Suggestions Module

The AI reads one PDF and suggests what students must know first. The teacher
accepts or rejects each suggestion. Students never see undecided ones, and
revision material cannot be published while any are waiting.

- `prerequisite-ai.ts`: what the AI is asked. The PDF text is sent as untrusted
  data, and the AI has no tools it can use. `src/server/ai` sends the request to
  the service chosen in `.env`.
- `clean-suggestions.ts`: checks the answer against the real course. Unknown
  pages and topics, existing links, loops and rejected titles are removed.
- `suggestions.service.ts`: access checks, the 5-minute wait between paid
  requests for one PDF, and the teacher's decision.
