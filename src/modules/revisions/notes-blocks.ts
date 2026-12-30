export type NotesBlock =
  | { type: "heading" | "subheading" | "text" | "code"; text: string }
  | { type: "list"; items: string[] };

/**
 * Splits notes into parts to show. Only four marks have a meaning: "## " and
 * "### " start a heading, "- " a list item, and ``` surrounds code. All other
 * text is shown exactly as written.
 */
export function parseNotes(content: string): NotesBlock[] {
  const blocks: NotesBlock[] = [];
  let paragraph: string[] = [];
  let code: string[] | null = null;

  const endParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: "text", text: paragraph.join("\n") });
      paragraph = [];
    }
  };

  for (const line of content.split(/\r?\n/)) {
    if (line.trimStart().startsWith("```")) {
      if (code) {
        blocks.push({ type: "code", text: code.join("\n") });
        code = null;
      } else {
        endParagraph();
        code = [];
      }

      continue;
    }

    if (code) {
      code.push(line);
      continue;
    }

    const [, marks, heading] = line.match(/^(#{2,3})\s+(.+)$/) ?? [];
    const item = line.match(/^\s*-\s+(.+)$/)?.[1];

    if (heading) {
      endParagraph();
      blocks.push({
        type: marks === "##" ? "heading" : "subheading",
        text: heading,
      });
    } else if (item) {
      endParagraph();

      const last = blocks.at(-1);

      if (last?.type === "list") {
        last.items.push(item);
      } else {
        blocks.push({ type: "list", items: [item] });
      }
    } else if (line.trim()) {
      paragraph.push(line);
    } else {
      endParagraph();
    }
  }

  endParagraph();

  if (code) {
    blocks.push({ type: "code", text: code.join("\n") }); // Never closed.
  }

  return blocks;
}
