# Topics Module

Responsibilities:
- DSA topic catalog.
- Topic organization.
- Predefined prerequisite relationships.

AI must not independently invent prerequisite relationships. It can only make
suggestions, which a teacher accepts or rejects: see `../suggestions`.

"Add all topics" (`outline.service.ts`) uses the ready-made outline in
`dsa-outline.ts` for DSA courses, with prerequisites. For other subjects the AI
lists the topics, without prerequisites, because a teacher must confirm those.
