# Revisions Module

Responsibilities:
- Prerequisite matching.
- Revision card generation.
- Teacher review and editing.
- Approval and publication.
- Student access to published material.

Unresolved prerequisites must block publication.

AI notes (`notes-ai.ts`, `generate-notes.service.ts`) cover the topic's
confirmed prerequisites and start as a DRAFT. They follow the same review as
material written by a teacher. A placeholder draft is saved before the request,
which stops a double click from sending two.
