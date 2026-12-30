// Words that only say "this is a file".
const EMPTY_WORDS =
  /\b(scan(ned)?|doc(ument)?|file|img|image|untitled|download(ed)?|pdf|copy|new|microsoft|word)\b/gi;
// Words that need the topic beside them, such as "Lecture 3".
const PART_WORDS =
  /\b(lecture|lec|notes?|unit|chapter|class|part|module|week|slides?|day)\b/gi;

const hasWords = (text: string) => /\p{L}[\p{L}\p{M}]+/u.test(text);

/**
 * Suggests a readable title for an uploaded file:
 * "binary_trees-final(1).pdf" becomes "Binary trees", "lecture 3.pdf" becomes
 * "Trees: Lecture 3", and "scan0012.pdf" becomes "Trees notes".
 */
export function suggestPdfTitle(
  fileName: string,
  topicTitle: string,
  usedTitles: string[] = [],
): string {
  const name = fileName
    .normalize("NFC")
    .replace(/\.pdf$/i, "")
    .replace(/\(\d+\)/g, " ")
    .replace(/[_\-.\s]+/g, " ")
    .trim()
    .replace(/( (final|copy))+$/i, "");
  const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
  const meaning = name.replace(/\d+/g, " ").replace(EMPTY_WORDS, " ");

  let title = capitalized;

  if (!hasWords(meaning)) {
    title = `${topicTitle} notes`;
  } else if (!hasWords(meaning.replace(PART_WORDS, " "))) {
    title = `${topicTitle}: ${capitalized}`;
  }

  title = title.slice(0, 140).trim();

  const used = new Set(usedTitles.map((other) => other.trim().toLowerCase()));
  let result = title;

  for (let number = 2; used.has(result.toLowerCase()); number++) {
    result = `${title} ${number}`;
  }

  return result;
}
