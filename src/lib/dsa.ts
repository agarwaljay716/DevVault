export type DsaTopic = { id: string; title: string; category: string; difficulty: 'BEGINNER'|'INTERMEDIATE'|'ADVANCED'; url: string };

export const DSA_TOPICS: DsaTopic[] = [
  { id: 'arrays-basics', title: 'Arrays & Strings Basics', category: 'Arrays', difficulty: 'BEGINNER', url: 'https://leetcode.com/problemset/' },
  { id: 'two-pointers', title: 'Two Pointers', category: 'Arrays', difficulty: 'BEGINNER', url: 'https://leetcode.com/tag/two-pointers/' },
  { id: 'sliding-window', title: 'Sliding Window', category: 'Arrays', difficulty: 'INTERMEDIATE', url: 'https://leetcode.com/tag/sliding-window/' },
  { id: 'hashing', title: 'Hash Maps & Sets', category: 'Hashing', difficulty: 'BEGINNER', url: 'https://leetcode.com/tag/hash-table/' },
  { id: 'stack-queue', title: 'Stack & Queue', category: 'Stack/Queue', difficulty: 'BEGINNER', url: 'https://leetcode.com/tag/stack/' },
  { id: 'binary-search', title: 'Binary Search', category: 'Searching', difficulty: 'BEGINNER', url: 'https://leetcode.com/tag/binary-search/' },
  { id: 'linked-list', title: 'Linked List', category: 'Linked List', difficulty: 'BEGINNER', url: 'https://leetcode.com/tag/linked-list/' },
  { id: 'trees', title: 'Binary Trees & BST', category: 'Trees', difficulty: 'INTERMEDIATE', url: 'https://leetcode.com/tag/tree/' },
  { id: 'graphs', title: 'Graphs (BFS/DFS)', category: 'Graphs', difficulty: 'INTERMEDIATE', url: 'https://leetcode.com/tag/graph/' },
  { id: 'dp', title: 'Dynamic Programming Basics', category: 'DP', difficulty: 'ADVANCED', url: 'https://leetcode.com/tag/dynamic-programming/' },
];

export type DsaStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'SOLVED' | 'REVISION';
export const DSA_STATUS_LABEL: Record<DsaStatus, string> = { NOT_STARTED: 'Not started', IN_PROGRESS: 'In progress', SOLVED: 'Solved', REVISION: 'Revision' };
