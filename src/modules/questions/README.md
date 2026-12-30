# Questions Module

A question bank for each topic, so the same question is not sent to the AI
twice. Students ask without an account; nothing records who asked.

1. The same words asked before: the saved answer is returned.
2. Similar words: the student sees up to three saved questions first.
3. Otherwise the AI answers, adds three related questions, and everything is
   saved for the topic.

- Matching (`src/lib/text-search.ts`) compares words, not meaning.
- The AI gets at most four fitting pages, only from PDFs students may open.
- New answers are visible at once and marked as not checked. Teachers approve,
  edit, hide or delete them. A hidden question is not answered again.
- A classroom can send 30 new questions to the AI per hour. Saved answers do
  not count.

A teacher can also fill a topic with about ten common questions in one AI
request, so students wait less. They are marked as not checked too. A hidden
marker row (`!starter`) limits this to one request in five minutes for each topic.
