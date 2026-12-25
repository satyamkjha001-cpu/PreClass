/** "topicId needs prerequisiteTopicId first." */
export type PrerequisiteLink = {
  topicId: string;
  prerequisiteTopicId: string;
};

/**
 * Returns true when adding the link would create a loop, such as
 * Trees -> Recursion -> Trees, which would leave no topic to start with.
 *
 * It walks the existing links from the new prerequisite. Reaching the topic
 * again means the topic is already required, directly or indirectly, by its
 * own prerequisite.
 */
export function wouldCreateCycle(
  links: PrerequisiteLink[],
  { topicId, prerequisiteTopicId }: PrerequisiteLink,
): boolean {
  const toVisit = [prerequisiteTopicId];
  const visited = new Set<string>();

  while (toVisit.length > 0) {
    const current = toVisit.pop()!;

    if (current === topicId) {
      return true;
    }

    if (visited.has(current)) {
      continue;
    }

    visited.add(current);

    for (const link of links) {
      if (link.topicId === current) {
        toVisit.push(link.prerequisiteTopicId);
      }
    }
  }

  return false;
}
