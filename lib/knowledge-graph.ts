import { catalog, tracks, type Question } from "./catalog";
import { skillProfile, type PracticeAnswers } from "./learning-insights";

export type TrackName = (typeof tracks)[number];

export interface TopicDependency {
  topicId: string;
  prerequisiteIds: string[];
  description?: string;
}

export type TopicProgressStatus =
  | "not-started"
  | "in-progress"
  | "completed"
  | "needs-improvement";

export interface KnowledgeNode {
  id: string;
  track: TrackName;
  topic: string;
  description: string;
  total: number;
  solved: number;
  attempted: number;
  coverage: number;
  quizAccuracy: number | null;
  quizAttempts: number;
  status: TopicProgressStatus;
  practiceHref: string;
  firstExerciseId?: string;
  prerequisiteIds: string[];
  dependentIds: string[];
}

export interface KnowledgeEdge {
  from: string;
  to: string;
}

export interface DependencyValidationResult {
  valid: boolean;
  missingReferences: Array<{ topicId: string; missingId: string }>;
  duplicates: Array<{ topicId: string; prerequisiteId?: string }>;
  cycles: string[][];
}

export interface TopicRecommendation {
  topicId: string;
  topic: string;
  track: TrackName;
  priority: "prerequisite" | "needs-improvement" | "ready" | "unlocks-more";
  reason: string;
  status: TopicProgressStatus;
  practiceHref: string;
  unlockedCount: number;
}

export interface PositionedNode extends KnowledgeNode {
  layer: number;
  x: number;
  y: number;
}

export interface GraphLayout {
  nodes: PositionedNode[];
  edges: KnowledgeEdge[];
  width: number;
  height: number;
}

export function makeTopicId(track: TrackName, topic: string): string {
  return `${track}::${topic}`;
}

/**
 * Curated prerequisite relationships mapped strictly to real OpenFlow catalog topics.
 * Format for topicId: `${track}::${topic}`
 */
export const topicDependencies: TopicDependency[] = [
  // DSA Track
  {
    topicId: "DSA::Arrays",
    prerequisiteIds: [],
    description: "Contiguous sequences, prefix sums, and in-place indexing patterns.",
  },
  {
    topicId: "DSA::Strings",
    prerequisiteIds: ["DSA::Arrays"],
    description: "Character arrays, frequency counting, and string manipulation.",
  },
  {
    topicId: "DSA::Hash maps",
    prerequisiteIds: ["DSA::Arrays"],
    description: "Constant-time lookups, grouping, and memoized indexing.",
  },
  {
    topicId: "DSA::Two pointers",
    prerequisiteIds: ["DSA::Arrays"],
    description: "Converging or fast/slow index traversal on ordered sequences.",
  },
  {
    topicId: "DSA::Sliding window",
    prerequisiteIds: ["DSA::Arrays", "DSA::Two pointers", "DSA::Hash maps"],
    description: "Dynamic contiguous subarray and substring optimization.",
  },
  {
    topicId: "DSA::Sorting & intervals",
    prerequisiteIds: ["DSA::Arrays", "DSA::Two pointers"],
    description: "Ordering data and merging or scheduling overlapping ranges.",
  },
  {
    topicId: "DSA::Binary search",
    prerequisiteIds: ["DSA::Arrays", "DSA::Sorting & intervals"],
    description: "Logarithmic search over sorted arrays and monotonic answer spaces.",
  },
  {
    topicId: "DSA::Linked lists",
    prerequisiteIds: ["DSA::Arrays", "DSA::Two pointers"],
    description: "Pointer-based linear structures, reversal, and cycle detection.",
  },
  {
    topicId: "DSA::Stacks",
    prerequisiteIds: ["DSA::Arrays", "DSA::Linked lists"],
    description: "LIFO state tracking, monotonic stacks, and expression evaluation.",
  },
  {
    topicId: "DSA::Bit manipulation",
    prerequisiteIds: ["DSA::Arrays"],
    description: "Binary representations, bitmasks, and XOR invariants.",
  },
  {
    topicId: "DSA::Recursion",
    prerequisiteIds: ["DSA::Arrays", "DSA::Stacks"],
    description: "Self-referential decomposition, base cases, and call-stack reasoning.",
  },
  {
    topicId: "DSA::Backtracking",
    prerequisiteIds: ["DSA::Recursion"],
    description: "Systematic search with pruning over decision trees.",
  },
  {
    topicId: "DSA::Trees & DFS",
    prerequisiteIds: ["DSA::Recursion", "DSA::Stacks"],
    description: "Hierarchical structures and depth-first traversal orders.",
  },
  {
    topicId: "DSA::Graphs & BFS",
    prerequisiteIds: ["DSA::Trees & DFS", "DSA::Hash maps"],
    description: "Arbitrary networks, shortest paths, and breadth-first exploration.",
  },
  {
    topicId: "DSA::Heaps",
    prerequisiteIds: ["DSA::Arrays", "DSA::Trees & DFS"],
    description: "Priority queues for top-k queries and streaming order statistics.",
  },
  {
    topicId: "DSA::Greedy algorithms",
    prerequisiteIds: ["DSA::Sorting & intervals", "DSA::Heaps"],
    description: "Locally optimal choices that yield globally optimal solutions.",
  },
  {
    topicId: "DSA::Dynamic programming",
    prerequisiteIds: ["DSA::Recursion", "DSA::Hash maps"],
    description: "Optimal substructure and overlapping subproblems with memoization or tabulation.",
  },

  // Aptitude Track
  {
    topicId: "Aptitude::Number systems",
    prerequisiteIds: [],
    description: "Divisibility, remainders, modular arithmetic, and number properties.",
  },
  {
    topicId: "Aptitude::Ratios",
    prerequisiteIds: ["Aptitude::Number systems"],
    description: "Proportional comparisons, scaling, and part-to-whole relationships.",
  },
  {
    topicId: "Aptitude::Percentages",
    prerequisiteIds: ["Aptitude::Ratios"],
    description: "Percent change, successive shifts, and base-value reasoning.",
  },
  {
    topicId: "Aptitude::Averages",
    prerequisiteIds: ["Aptitude::Number systems"],
    description: "Arithmetic means, totals, and effect of adding or removing elements.",
  },
  {
    topicId: "Aptitude::Weighted averages",
    prerequisiteIds: ["Aptitude::Averages", "Aptitude::Ratios"],
    description: "Combining groups with unequal sizes or weights.",
  },
  {
    topicId: "Aptitude::Mixtures & concentration",
    prerequisiteIds: ["Aptitude::Weighted averages", "Aptitude::Percentages"],
    description: "Alligation, dilution, and concentration balance problems.",
  },
  {
    topicId: "Aptitude::Simple interest",
    prerequisiteIds: ["Aptitude::Percentages"],
    description: "Linear interest accrual over principal, rate, and time.",
  },
  {
    topicId: "Aptitude::Compound interest",
    prerequisiteIds: ["Aptitude::Simple interest", "Aptitude::Percentages"],
    description: "Exponential compounding and successive growth calculations.",
  },
  {
    topicId: "Aptitude::Speed & distance",
    prerequisiteIds: ["Aptitude::Ratios", "Aptitude::Averages"],
    description: "Relative speed, average speed, and unit conversions.",
  },
  {
    topicId: "Aptitude::Time & work",
    prerequisiteIds: ["Aptitude::Ratios"],
    description: "Combined rates, efficiency ratios, and work completion timelines.",
  },
  {
    topicId: "Aptitude::Time zones",
    prerequisiteIds: ["Aptitude::Number systems"],
    description: "UTC offsets, crossing day boundaries, and elapsed travel time.",
  },
  {
    topicId: "Aptitude::Permutations",
    prerequisiteIds: ["Aptitude::Number systems"],
    description: "Counting principles, factorials, and ordered arrangements.",
  },
  {
    topicId: "Aptitude::Probability",
    prerequisiteIds: ["Aptitude::Permutations", "Aptitude::Ratios"],
    description: "Sample spaces, conditional events, and complementary odds.",
  },
  {
    topicId: "Aptitude::Data interpretation",
    prerequisiteIds: ["Aptitude::Percentages", "Aptitude::Averages", "Aptitude::Ratios"],
    description: "Extracting insights and comparing metrics across tables and charts.",
  },
  {
    topicId: "Aptitude::Logical reasoning",
    prerequisiteIds: [],
    description: "Deductive inference, seating arrangements, and constraint satisfaction.",
  },
  {
    topicId: "Aptitude::Verbal reasoning",
    prerequisiteIds: ["Aptitude::Logical reasoning"],
    description: "Reading comprehension, assumptions, and argument evaluation.",
  },

  // CS Fundamentals Track
  {
    topicId: "CS fundamentals::Data structures",
    prerequisiteIds: [],
    description: "Core trade-offs between arrays, hash tables, trees, and graphs.",
  },
  {
    topicId: "CS fundamentals::OOP",
    prerequisiteIds: [],
    description: "Encapsulation, inheritance, polymorphism, and dynamic dispatch.",
  },
  {
    topicId: "CS fundamentals::Git",
    prerequisiteIds: [],
    description: "Version control DAGs, branching, rebasing, and merge conflict resolution.",
  },
  {
    topicId: "CS fundamentals::DBMS",
    prerequisiteIds: ["CS fundamentals::Data structures"],
    description: "Transactions, ACID guarantees, indexing, and normalization.",
  },
  {
    topicId: "CS fundamentals::SQL",
    prerequisiteIds: ["CS fundamentals::DBMS"],
    description: "Relational queries, joins, NULL semantics, and aggregations.",
  },
  {
    topicId: "CS fundamentals::Operating systems",
    prerequisiteIds: ["CS fundamentals::Data structures"],
    description: "Processes, scheduling, virtual memory, deadlocks, and paging.",
  },
  {
    topicId: "CS fundamentals::Networks",
    prerequisiteIds: ["CS fundamentals::Operating systems"],
    description: "TCP/IP layering, HTTP semantics, caching, and transport reliability.",
  },
];

/**
 * Validates dependency definitions against known catalog topic IDs:
 * - Missing topic references (for topicId or prerequisiteIds)
 * - Duplicate topic definitions or duplicate prerequisite entries
 * - Circular dependency chains (including self-dependencies)
 */
export function validateDependencies(
  dependencies: TopicDependency[],
  validTopicIds: Set<string>,
): DependencyValidationResult {
  const missingReferences: Array<{ topicId: string; missingId: string }> = [];
  const duplicates: Array<{ topicId: string; prerequisiteId?: string }> = [];
  const seenTopics = new Set<string>();
  const adjacency = new Map<string, string[]>();

  for (const dep of dependencies) {
    if (!validTopicIds.has(dep.topicId)) {
      missingReferences.push({ topicId: dep.topicId, missingId: dep.topicId });
    }
    if (seenTopics.has(dep.topicId)) {
      duplicates.push({ topicId: dep.topicId });
    }
    seenTopics.add(dep.topicId);

    const seenPrereqs = new Set<string>();
    const validPrereqs: string[] = [];
    for (const prereqId of dep.prerequisiteIds) {
      if (!validTopicIds.has(prereqId)) {
        missingReferences.push({ topicId: dep.topicId, missingId: prereqId });
      }
      if (seenPrereqs.has(prereqId)) {
        duplicates.push({ topicId: dep.topicId, prerequisiteId: prereqId });
      } else {
        seenPrereqs.add(prereqId);
        validPrereqs.push(prereqId);
      }
    }
    adjacency.set(dep.topicId, [...(adjacency.get(dep.topicId) ?? []), ...validPrereqs]);
  }

  // 3-color DFS cycle detection: 0 = unvisited, 1 = visiting, 2 = visited
  const state = new Map<string, number>();
  const stack: string[] = [];
  const cycles: string[][] = [];

  function dfs(nodeId: string) {
    state.set(nodeId, 1);
    stack.push(nodeId);
    const nextList = adjacency.get(nodeId) ?? [];
    for (const nextId of nextList) {
      const nextState = state.get(nextId) ?? 0;
      if (nextState === 1) {
        const cycleStart = stack.indexOf(nextId);
        cycles.push([...stack.slice(cycleStart), nextId]);
      } else if (nextState === 0) {
        dfs(nextId);
      }
    }
    stack.pop();
    state.set(nodeId, 2);
  }

  for (const nodeId of adjacency.keys()) {
    if ((state.get(nodeId) ?? 0) === 0) dfs(nodeId);
  }

  return {
    valid: missingReferences.length === 0 && duplicates.length === 0 && cycles.length === 0,
    missingReferences,
    duplicates,
    cycles,
  };
}

function isTrackName(value: string): value is TrackName {
  return tracks.some(track => track === value);
}

export function getCatalogTopicIds(): Set<string> {
  const ids = new Set<string>();
  for (const q of catalog) {
    if (!isTrackName(q.track)) continue;
    ids.add(makeTopicId(q.track, q.topic));
  }
  return ids;
}

function classifyTopicStatus(item: {
  total: number;
  solved: number;
  attempted: number;
  quizAccuracy: number | null;
}): TopicProgressStatus {
  if (item.total > 0 && item.solved === item.total) return "completed";
  if (item.quizAccuracy !== null && item.quizAccuracy < 60 && item.attempted > 0) {
    return "needs-improvement";
  }
  if (item.attempted > 0) return "in-progress";
  return "not-started";
}

function getFirstExerciseByTopic(): Map<string, Question> {
  const map = new Map<string, Question>();
  for (const q of catalog) {
    if (!isTrackName(q.track)) continue;
    const id = makeTopicId(q.track, q.topic);
    if (!map.has(id)) map.set(id, q);
  }
  return map;
}

/**
 * Safe traversal returning all transitive prerequisite IDs without risking infinite loops.
 */
export function getAllPrerequisiteIds(
  topicId: string,
  dependencies: TopicDependency[] = topicDependencies,
): string[] {
  const depMap = new Map(dependencies.map(d => [d.topicId, d.prerequisiteIds]));
  const visited = new Set<string>();
  const result: string[] = [];

  function walk(current: string) {
    for (const prereq of depMap.get(current) ?? []) {
      if (prereq === topicId || visited.has(prereq)) continue;
      visited.add(prereq);
      result.push(prereq);
      walk(prereq);
    }
  }
  walk(topicId);
  return result;
}

/**
 * Safe traversal returning all transitive dependent topic IDs.
 */
export function getAllDependentIds(
  topicId: string,
  dependencies: TopicDependency[] = topicDependencies,
): string[] {
  const dependents = new Map<string, string[]>();
  for (const dep of dependencies) {
    for (const prereq of dep.prerequisiteIds) {
      const list = dependents.get(prereq) ?? [];
      list.push(dep.topicId);
      dependents.set(prereq, list);
    }
  }
  const visited = new Set<string>();
  const result: string[] = [];

  function walk(current: string) {
    for (const next of dependents.get(current) ?? []) {
      if (next === topicId || visited.has(next)) continue;
      visited.add(next);
      result.push(next);
      walk(next);
    }
  }
  walk(topicId);
  return result;
}

/**
 * Builds KnowledgeNode records directly from OpenFlow's skillProfile & catalog.
 */
export function buildKnowledgeGraph(
  answers: PracticeAnswers,
  dependencies: TopicDependency[] = topicDependencies,
  trackFilter?: TrackName,
): { nodes: KnowledgeNode[]; edges: KnowledgeEdge[] } {
  const profile = skillProfile(answers);
  const firstByTopic = getFirstExerciseByTopic();
  const depMap = new Map(dependencies.map(d => [d.topicId, d]));

  const dependentsMap = new Map<string, string[]>();
  for (const dep of dependencies) {
    for (const prereq of dep.prerequisiteIds) {
      const list = dependentsMap.get(prereq) ?? [];
      if (!list.includes(dep.topicId)) list.push(dep.topicId);
      dependentsMap.set(prereq, list);
    }
  }

  const allNodes: KnowledgeNode[] = profile.map(item => {
    const id = makeTopicId(item.track, item.topic);
    const dep = depMap.get(id);
    const first = firstByTopic.get(id);
    const practiceHref = first
      ? `/practice/${first.id}`
      : `/dashboard?${new URLSearchParams({ track: item.track }).toString()}`;
    return {
      id,
      track: item.track,
      topic: item.topic,
      description: dep?.description ?? `Practice exercises for ${item.topic}.`,
      total: item.total,
      solved: item.solved,
      attempted: item.attempted,
      coverage: item.coverage,
      quizAccuracy: item.quizAccuracy,
      quizAttempts: item.quizAttempts,
      status: classifyTopicStatus(item),
      practiceHref,
      firstExerciseId: first?.id,
      prerequisiteIds: dep?.prerequisiteIds ?? [],
      dependentIds: dependentsMap.get(id) ?? [],
    };
  });

  const nodes = trackFilter ? allNodes.filter(n => n.track === trackFilter) : allNodes;
  const visibleIds = new Set(nodes.map(n => n.id));
  const edges: KnowledgeEdge[] = [];

  for (const node of nodes) {
    for (const prereqId of node.prerequisiteIds) {
      if (visibleIds.has(prereqId)) {
        edges.push({ from: prereqId, to: node.id });
      }
    }
  }

  return { nodes, edges };
}

/**
 * Computes deterministic, explainable learning recommendations from real progress and graph topology.
 */
export function getTopicRecommendations(
  selectedTopicId: string | null,
  nodes: KnowledgeNode[],
  limit = 4,
): TopicRecommendation[] {
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const recs: TopicRecommendation[] = [];
  const added = new Set<string>();

  function pushRec(node: KnowledgeNode, priority: TopicRecommendation["priority"], reason: string) {
    if (added.has(node.id) || node.status === "completed") return;
    added.add(node.id);
    recs.push({
      topicId: node.id,
      topic: node.topic,
      track: node.track,
      priority,
      reason,
      status: node.status,
      practiceHref: node.practiceHref,
      unlockedCount: node.dependentIds.filter(id => nodeMap.has(id)).length,
    });
  }

  // 1. Incomplete prerequisites for the selected topic
  if (selectedTopicId) {
    const selected = nodeMap.get(selectedTopicId);
    if (selected) {
      const prereqs = selected.prerequisiteIds
        .map(id => nodeMap.get(id))
        .filter((n): n is KnowledgeNode => n !== undefined && n.status !== "completed")
        .sort((a, b) => {
          const aWeak = a.status === "needs-improvement" ? 0 : 1;
          const bWeak = b.status === "needs-improvement" ? 0 : 1;
          return aWeak - bWeak || b.dependentIds.length - a.dependentIds.length;
        });

      for (const prereq of prereqs) {
        const reason =
          prereq.status === "needs-improvement"
            ? `Prerequisite for ${selected.topic} and currently needs improvement (${prereq.quizAccuracy}% quiz accuracy).`
            : `Complete this prerequisite before tackling ${selected.topic}.`;
        pushRec(prereq, "prerequisite", reason);
      }
    }
  }

  // 2. Topics needing improvement based on real quiz accuracy data
  const weakTopics = nodes
    .filter(n => n.status === "needs-improvement")
    .sort((a, b) => b.dependentIds.length - a.dependentIds.length || (a.quizAccuracy ?? 100) - (b.quizAccuracy ?? 100));

  for (const node of weakTopics) {
    pushRec(
      node,
      "needs-improvement",
      `Review this foundational topic (${node.quizAccuracy}% quiz accuracy across ${node.quizAttempts} attempts).`,
    );
  }

  // 3. Ready topics whose direct prerequisites are all completed (ranked by unlocked count)
  const readyTopics = nodes
    .filter(n => {
      if (n.status === "completed") return false;
      const visiblePrereqs = n.prerequisiteIds.filter(id => nodeMap.has(id));
      return visiblePrereqs.every(id => nodeMap.get(id)?.status === "completed");
    })
    .sort((a, b) => b.dependentIds.length - a.dependentIds.length || b.attempted - a.attempted);

  for (const node of readyTopics) {
    const unlocked = node.dependentIds.filter(id => nodeMap.has(id)).length;
    const reason =
      unlocked > 0
        ? `Prerequisites satisfied. Unlocks ${unlocked} dependent ${unlocked === 1 ? "topic" : "topics"}.`
        : "Prerequisites satisfied. Ready to practice now.";
    pushRec(node, unlocked > 0 ? "unlocks-more" : "ready", reason);
  }

  return recs.slice(0, Math.max(0, limit));
}

export const NODE_WIDTH = 188;
export const NODE_HEIGHT = 76;
const COL_GAP = 72;
const ROW_GAP = 28;
const PADDING_X = 36;
const PADDING_Y = 36;

/**
 * Deterministic left-to-right layered layout (topological depth from roots).
 * Handles cycles defensively using a recursion guard.
 */
export function computeLayeredLayout(
  nodes: KnowledgeNode[],
  edges: KnowledgeEdge[],
): GraphLayout {
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const incoming = new Map<string, string[]>();
  for (const node of nodes) incoming.set(node.id, []);
  for (const edge of edges) {
    if (nodeMap.has(edge.from) && nodeMap.has(edge.to)) {
      incoming.get(edge.to)!.push(edge.from);
    }
  }

  const layerMemo = new Map<string, number>();
  const visiting = new Set<string>();

  function getLayer(id: string): number {
    if (layerMemo.has(id)) return layerMemo.get(id)!;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const parents = incoming.get(id) ?? [];
    const layer = parents.length ? Math.max(...parents.map(p => getLayer(p) + 1)) : 0;
    visiting.delete(id);
    layerMemo.set(id, layer);
    return layer;
  }

  const columns = new Map<number, KnowledgeNode[]>();
  for (const node of nodes) {
    const layer = getLayer(node.id);
    const col = columns.get(layer) ?? [];
    col.push(node);
    columns.set(layer, col);
  }

  const sortedLayers = Array.from(columns.keys()).sort((a, b) => a - b);
  let maxRows = 1;
  for (const layer of sortedLayers) {
    const col = columns.get(layer)!;
    col.sort((a, b) => b.dependentIds.length - a.dependentIds.length || a.topic.localeCompare(b.topic));
    if (col.length > maxRows) maxRows = col.length;
  }

  const totalHeight = Math.max(320, maxRows * NODE_HEIGHT + Math.max(0, maxRows - 1) * ROW_GAP + PADDING_Y * 2);
  const totalWidth = Math.max(
    640,
    sortedLayers.length * NODE_WIDTH + Math.max(0, sortedLayers.length - 1) * COL_GAP + PADDING_X * 2,
  );

  const positioned: PositionedNode[] = [];
  for (const layer of sortedLayers) {
    const col = columns.get(layer)!;
    const colHeight = col.length * NODE_HEIGHT + Math.max(0, col.length - 1) * ROW_GAP;
    const startY = Math.round((totalHeight - colHeight) / 2);
    const x = PADDING_X + layer * (NODE_WIDTH + COL_GAP);
    col.forEach((node, row) => {
      positioned.push({
        ...node,
        layer,
        x,
        y: startY + row * (NODE_HEIGHT + ROW_GAP),
      });
    });
  }

  return { nodes: positioned, edges, width: totalWidth, height: totalHeight };
}
