export type Source = {
  id: string;
  title: string;
  type: 'video' | 'article' | 'paper' | 'tweet' | 'podcast' | 'project' | 'research' | 'idea' | 'image' | 'pdf' | 'text' | 'file';
  url?: string;
  summary?: string;
  date?: string;
};

export interface QAPair {
  id: string;
  question: string;
  answer: string;
  sources: string[]; // IDs of sources
}

export const mockDocuments: Source[] = [
  {
    id: '1',
    title: 'Project Atlas Notes',
    summary: 'Automation ideas for logistics systems including drone delivery integration and warehouse robotics.',
    type: 'project'
  },
  {
    id: '2',
    title: 'Client TGM Express',
    summary: 'Freight automation proposal, SLA requirements, and quarterly goals for TGM Express.',
    type: 'project'
  },
  {
    id: '3',
    title: 'AI Research Snippets',
    summary: 'Notes on vector embeddings, RAG architectures, and local LLM performance optimization.',
    type: 'research'
  },
  {
    id: '4',
    title: 'Startup Idea: Vrain',
    summary: 'Concept for a personal knowledge base that uses a graph interface to visualize thoughts.',
    type: 'idea'
  },
  {
    id: '5',
    title: 'Meeting Notes: Q1 Strategy',
    summary: 'Focus on MVP delivery, minimalist design language, and user retention metrics.',
    type: 'project'
  },
  {
    id: '6',
    title: 'React Performance',
    summary: 'Optimization techniques for large graph visualizations using canvas and WebGL.',
    type: 'research'
  },
  {
    id: '7',
    title: 'Neural Interfaces',
    summary: 'Speculative research on BCI (Brain Computer Interfaces) and future UI paradigms.',
    type: 'idea'
  }
];

export const mockQA: QAPair[] = [
  {
    id: 'q1',
    question: "What are my automation projects?",
    answer: "You are currently working on automation for Project Atlas (logistics/warehouse robotics) and a freight automation proposal for Client TGM Express.",
    sources: ['1', '2']
  },
  {
    id: 'q2',
    question: "Summarize my AI research.",
    answer: "Your AI research focuses on vector embeddings, RAG architectures, local LLM optimization, and performance techniques for React graph visualizations.",
    sources: ['3', '6']
  },
  {
    id: 'q3',
    question: "any startup ideas?",
    answer: "Yes, you have a concept called 'Vrain'—a personal knowledge base with a graph visualization interface. You also have notes on Neural Interfaces.",
    sources: ['4', '7']
  }
];
