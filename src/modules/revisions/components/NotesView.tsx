import { parseNotes, type NotesBlock } from "@/modules/revisions/notes-blocks";

/** Shows revision notes with headings, lists and code. */
export default function NotesView({ content }: { content: string }) {
  return (
    <div className="space-y-4 text-sm leading-7 text-slate-700">
      {parseNotes(content).map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </div>
  );
}

function Block({ block }: { block: NotesBlock }) {
  switch (block.type) {
    case "heading":
      return (
        <h4 className="border-t border-slate-200 pt-5 text-lg font-semibold text-slate-900">
          {block.text}
        </h4>
      );
    case "subheading":
      return <h5 className="font-semibold text-slate-900">{block.text}</h5>;
    case "list":
      return (
        <ul className="list-disc space-y-1 pl-5">
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      );
    case "code":
      return (
        <pre className="overflow-x-auto rounded-lg bg-slate-50 p-4 leading-6">
          {block.text}
        </pre>
      );
    case "text":
      return <p className="whitespace-pre-wrap">{block.text}</p>;
  }
}
