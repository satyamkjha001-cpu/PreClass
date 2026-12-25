import {
  wouldCreateCycle,
  type PrerequisiteLink,
} from "@/modules/topics/prerequisite-graph";
import type { AiSuggestion } from "./prerequisite-ai";

const MAX_SUGGESTIONS = 10;

type CourseContext = {
  topicId: string;
  /** In the order they were numbered for the AI. */
  courseTopics: { id: string; title: string }[];
  /** Every prerequisite link of the course. */
  links: PrerequisiteLink[];
  /** Already rejected, or waiting for a decision from another PDF. */
  excludedTitles: string[];
  /** Pages that contain text. */
  pageNumbers: number[];
};

const normalize = (title: string) => title.trim().toLowerCase();

/**
 * Checks the AI's answer against the real course. The PDF could have
 * influenced that answer, so nothing in it is trusted: topics and pages must
 * exist, and links that are already there or would create a loop are dropped.
 */
export function cleanSuggestions(
  suggestions: AiSuggestion[],
  { topicId, courseTopics, links, excludedTitles, pageNumbers }: CourseContext,
) {
  const knownPages = new Set(pageNumbers);
  const usedTitles = new Set(excludedTitles.map(normalize));
  const usedTopics = new Set(
    links
      .filter((link) => link.topicId === topicId)
      .map((link) => link.prerequisiteTopicId),
  );

  return suggestions
    .flatMap((suggestion) => {
      const title = suggestion.title.trim().slice(0, 150).trim();
      const pages = [...new Set(suggestion.pages)]
        .filter((page) => knownPages.has(page))
        .sort((a, b) => a - b);

      if (title.length < 2 || pages.length === 0) {
        return [];
      }

      // A topic with exactly this name wins over the AI's own choice.
      const sameName = courseTopics.find(
        (topic) => normalize(topic.title) === normalize(title),
      );
      const chosen =
        suggestion.match === "MISSING" || suggestion.topicNumber === null
          ? undefined
          : courseTopics[suggestion.topicNumber - 1];
      const topic = sameName ?? chosen;

      if (
        usedTitles.has(normalize(title)) ||
        (topic &&
          (usedTopics.has(topic.id) ||
            wouldCreateCycle(links, {
              topicId,
              prerequisiteTopicId: topic.id,
            })))
      ) {
        return [];
      }

      usedTitles.add(normalize(title));

      if (topic) {
        usedTopics.add(topic.id);
      }

      return [
        {
          title,
          explanation: suggestion.reason.trim().slice(0, 500),
          pageNumbers: pages,
          match: sameName
            ? ("FOUND" as const)
            : topic
              ? suggestion.match
              : ("MISSING" as const),
          matchedTopicId: topic?.id ?? null,
        },
      ];
    })
    .slice(0, MAX_SUGGESTIONS);
}
