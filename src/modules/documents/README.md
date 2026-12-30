# Documents Module

Responsibilities:
- Classroom document metadata.
- Private PDF uploads.
- Document processing status.
- Extracted text and source-page references.

Text is extracted during the upload, page by page, into `DocumentPage`. This is
fast enough for the 300-page limit, so there are no background workers.

Files are private. They live in `STORAGE_DIR` and are only served by
`/api/documents/[id]/file`, which checks access every time. Most hosting
services delete local files, so `src/server/storage/file-storage.ts` must be
switched to Cloudflare R2 before going online.

A PDF can also come from a Google link (`google-link.ts`), into up to 20 classes
at once. The file must be shared with "Anyone with the link". The server takes
only the file ID from the link and follows redirects only to Google's download
addresses. Each class gets its own copy; later changes in Google are not
copied. Drive folders are not supported.

AI summaries (`summaries.service.ts`) have fixed parts, described in
`summary.ts`. A new summary is a DRAFT that only the teacher sees. Students see
it after the teacher approves or edits it. `pdf-title.ts` suggests a readable
name for an uploaded file.
