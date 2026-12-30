export type OutlineTopic = {
  title: string;
  description: string;
  /** Titles of topics that come earlier in the outline. */
  prerequisites?: string[];
};

/** Checks whether a course is about data structures and algorithms. */
export function isDsaCourse(title: string): boolean {
  return /\bdsa\b|data\s+structures?/i.test(title);
}

/** A ready-made course, so the most common one needs no AI. */
export const DSA_OUTLINE: OutlineTopic[] = [
  {
    title: "Time and Space Complexity",
    description: "Big O notation, and comparing how fast algorithms grow.",
  },
  {
    title: "Arrays",
    description: "Indexing, inserting, deleting, and common array problems.",
    prerequisites: ["Time and Space Complexity"],
  },
  {
    title: "Strings",
    description: "Characters, substrings, and pattern matching.",
    prerequisites: ["Arrays"],
  },
  {
    title: "Searching",
    description: "Linear search and binary search.",
    prerequisites: ["Arrays", "Time and Space Complexity"],
  },
  {
    title: "Recursion",
    description: "Base case, recursive case, and the call stack.",
  },
  {
    title: "Sorting",
    description: "Bubble, selection, insertion, merge, and quick sort.",
    prerequisites: ["Arrays", "Recursion", "Time and Space Complexity"],
  },
  {
    title: "Two Pointers and Sliding Window",
    description: "Solving array and string problems in one pass.",
    prerequisites: ["Arrays", "Strings"],
  },
  {
    title: "Hashing",
    description: "Hash functions, collisions, hash maps, and sets.",
    prerequisites: ["Arrays"],
  },
  {
    title: "Linked Lists",
    description: "Singly, doubly, and circular lists.",
    prerequisites: ["Time and Space Complexity"],
  },
  {
    title: "Stacks",
    description: "Last in, first out, and its uses, such as matching brackets.",
    prerequisites: ["Arrays", "Linked Lists"],
  },
  {
    title: "Queues",
    description: "First in, first out, circular queues, and deques.",
    prerequisites: ["Arrays", "Linked Lists"],
  },
  {
    title: "Backtracking",
    description: "Trying choices and undoing them, such as in N-Queens.",
    prerequisites: ["Recursion"],
  },
  {
    title: "Binary Trees",
    description: "Tree terms, traversals, and height.",
    prerequisites: ["Recursion", "Linked Lists", "Queues"],
  },
  {
    title: "Binary Search Trees",
    description: "Searching, inserting, deleting, and balanced trees.",
    prerequisites: ["Binary Trees", "Searching"],
  },
  {
    title: "Heaps and Priority Queues",
    description: "Min heap, max heap, and heap sort.",
    prerequisites: ["Binary Trees", "Arrays"],
  },
  {
    title: "Tries",
    description: "Prefix trees for storing and finding words.",
    prerequisites: ["Strings", "Binary Trees"],
  },
  {
    title: "Greedy Algorithms",
    description: "Making the best choice at each step, and when it works.",
    prerequisites: ["Sorting"],
  },
  {
    title: "Dynamic Programming",
    description: "Memoization, tabulation, and classic problems.",
    prerequisites: ["Recursion", "Arrays"],
  },
  {
    title: "Graphs",
    description: "Graph terms, adjacency lists, and adjacency matrices.",
    prerequisites: ["Arrays", "Linked Lists"],
  },
  {
    title: "Graph Traversal",
    description: "Breadth-first search and depth-first search.",
    prerequisites: ["Graphs", "Queues", "Recursion"],
  },
  {
    title: "Shortest Paths",
    description: "Dijkstra, Bellman-Ford, and Floyd-Warshall.",
    prerequisites: ["Graph Traversal", "Heaps and Priority Queues"],
  },
  {
    title: "Disjoint Set Union",
    description: "Union by rank and path compression.",
    prerequisites: ["Graphs"],
  },
  {
    title: "Minimum Spanning Trees",
    description: "Kruskal and Prim.",
    prerequisites: [
      "Graphs",
      "Greedy Algorithms",
      "Disjoint Set Union",
      "Heaps and Priority Queues",
    ],
  },
  {
    title: "Bit Manipulation",
    description: "Binary numbers, and AND, OR, XOR, and shift operations.",
  },
];
