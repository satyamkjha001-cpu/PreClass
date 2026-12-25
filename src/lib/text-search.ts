/**
 * Small word-based search. It costs nothing, unlike asking an AI, but it
 * compares words and not their meaning.
 */

// Words that say nothing about the subject of a question.
const COMMON_WORDS = new Set(
  `a about an and any are as at be by can could define describe did do does
  explain for from get give have how i in is it its me mean meaning my of on or
  please should show tell that the their them there these they this to us use
  used using was we what when where which who why will with would you your`
    .split(/\s+/),
);

/** The same question typed with other capitals, spaces or marks is equal. */
export function normalizeText(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    // Keeps + and # because C, C++ and C# are different.
    .replace(/[^\p{L}\p{M}\p{N}+#]+/gu, " ")
    .trim();
}

/** "Recursion", "recursive" and "trees", "tree" become equal. */
function stem(word: string): string {
  const singular = word.replace(/(?<=.{3})s$/, "");

  return singular.replace(/(?<=.{4})(ions?|ive|ing|ed|al|e)$/, "");
}

export function keywords(text: string): Set<string> {
  return new Set(
    normalizeText(text)
      .split(" ")
      .filter((word) => word && !COMMON_WORDS.has(word))
      .map(stem),
  );
}

/** 0 means no shared keywords, 1 means the same keywords. */
export function similarity(a: Set<string>, b: Set<string>): number {
  const shared = [...a].filter((word) => b.has(word)).length;

  return shared === 0 ? 0 : (2 * shared) / (a.size + b.size);
}

/** The items most similar to the text, best first. */
export function findSimilar<Item>(
  text: string,
  items: Item[],
  getText: (item: Item) => string,
  { min, limit }: { min: number; limit: number },
): Item[] {
  const words = keywords(text);

  return items
    .map((item) => ({ item, score: similarity(words, keywords(getText(item))) }))
    .filter(({ score }) => score >= min)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ item }) => item);
}

/**
 * The pages that fit a question best, best first. A keyword found on few
 * pages counts more than one that is on every page.
 */
export function findPages<Page extends { text: string }>(
  question: string,
  pages: Page[],
  limit: number,
): Page[] {
  const pageWords = pages.map(({ text }) => keywords(text));
  const weights = [...keywords(question)].map((word) => {
    const count = pageWords.filter((words) => words.has(word)).length;

    return { word, weight: count && Math.log(1 + pages.length / count) };
  });

  return pages
    .map((page, index) => ({
      page,
      score: weights.reduce(
        (sum, { word, weight }) =>
          pageWords[index].has(word) ? sum + weight : sum,
        0,
      ),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ page }) => page);
}
