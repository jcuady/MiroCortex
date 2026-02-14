export type Source = {
  id: string;
  title: string;
  type: 'video' | 'article' | 'paper' | 'tweet' | 'podcast' | 'project' | 'research' | 'idea' | 'image' | 'pdf' | 'text' | 'file';
  url?: string;
  summary?: string;
  date?: string;
  chunks?: number; // Number of RAG chunks (0 = mock, undefined = unknown)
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
    summary: 'Automation ideas for logistics systems including drone delivery integration and warehouse robotics. This document discusses how RAG systems can optimize supply chain decisions by retrieving relevant historical data patterns.',
    type: 'project'
  },
  {
    id: '2',
    title: 'Client TGM Express',
    summary: 'Freight automation proposal, SLA requirements, and quarterly goals for TGM Express. Contains information about how RAG can be used to retrieve past shipping patterns and optimize routing algorithms.',
    type: 'project'
  },
  {
    id: '3',
    title: 'AI Research: RAG Fundamentals',
    summary: 'Comprehensive research on Retrieval-Augmented Generation (RAG), covering vector embeddings, semantic search, and how RAG improves LLM accuracy by grounding responses in specific knowledge sources. Includes implementation details for document indexing and retrieval algorithms.',
    type: 'research'
  },
  {
    id: '4',
    title: 'MiroCortex Architecture: Vector Database Design',
    summary: 'Technical documentation on how MiroCortex implements vector databases for document storage and retrieval. Covers embedding models, similarity scoring, and chunking strategies for optimal RAG performance.',
    type: 'research'
  },
  {
    id: '5',
    title: 'Meeting Notes: Q1 Strategy',
    summary: 'Focus on MVP delivery, minimalist design language, and user retention metrics. Discussion about how RAG will be showcased in the demo and user experience considerations for retrieval-based interactions.',
    type: 'project'
  },
  {
    id: '6',
    title: 'Performance Optimization: Embedding Models',
    summary: 'Analysis of different embedding models and their impact on RAG system performance. Compares OpenAI, Google, and open-source embedding models for speed, accuracy, and cost-effectiveness in document retrieval.',
    type: 'research'
  },
  {
    id: '7',
    title: 'User Studies: RAG Interaction Patterns',
    summary: 'Research findings on how users interact with RAG-based systems. Includes best practices for query formulation, source attribution, and handling of retrieval uncertainty in conversational interfaces.',
    type: 'research'
  },
  {
    id: '8',
    title: 'Vector Embeddings Explained',
    summary: 'Detailed explanation of vector embeddings and their role in RAG systems. Covers mathematical foundations, dimensionality considerations, and how semantic similarity enables effective document retrieval.',
    type: 'research'
  },
  {
    id: '9',
    title: 'Document Chunking Strategies',
    summary: 'Best practices for splitting documents into chunks for RAG systems. Discusses optimal chunk sizes, overlap strategies, and how different chunking approaches affect retrieval quality.',
    type: 'research'
  },
  {
    id: '10',
    title: 'RAG Evaluation Metrics',
    summary: 'Methodologies for evaluating RAG system performance, including retrieval accuracy, response relevance, and latency measurements. Includes benchmarks and comparison with non-RAG approaches.',
    type: 'research'
  }
];

export const mockQA: QAPair[] = [
  {
    id: 'q1',
    question: "What are my automation projects?",
    answer: "You are currently working on automation for Project Atlas (logistics/warehouse robotics) and a freight automation proposal for Client TGM Express.\n\n**Key Details:**\n- Project Atlas focuses on drone delivery integration and warehouse robotics, with RAG systems optimizing supply chain decisions by retrieving relevant historical data patterns\n- Client TGM Express involves freight automation with specific SLA requirements, using RAG to retrieve past shipping patterns and optimize routing algorithms\n- Both projects aim to increase efficiency and reduce operational costs\n\n**Source:** Project Atlas Notes, Client TGM Express",
    sources: ['1', '2']
  },
  {
    id: 'q2',
    question: "Summarize my AI research.",
    answer: "Your AI research focuses on vector embeddings, RAG architectures, local LLM optimization, and performance techniques for React graph visualizations.\n\n**Key Areas:**\n1. **Vector Embeddings** - Techniques for converting documents to numerical representations\n2. **RAG Architectures** - Retrieval-Augmented Generation for contextual responses\n3. **Local LLM Performance** - Optimization strategies for running models efficiently\n4. **React Graph Performance** - Techniques for visualizing large datasets\n\n**RAG Implementation Details:**\n- Vector database design for document storage and retrieval\n- Different embedding models and their performance impact\n- User interaction patterns with RAG-based systems\n\n**Source:** AI Research: RAG Fundamentals, Performance Optimization: Embedding Models",
    sources: ['3', '6']
  },
  {
    id: 'q3',
    question: "Tell me about RAG fundamentals",
    answer: "RAG (Retrieval-Augmented Generation) is a technique that combines information retrieval with language model generation to produce more accurate and contextually relevant responses.\n\n**How RAG Works:**\n1. **Query Processing** - User query is converted to embeddings\n2. **Retrieval** - Similar documents/chunks are retrieved from knowledge base\n3. **Augmentation** - Retrieved context is combined with original query\n4. **Generation** - Language model generates response using both query and context\n\n**Benefits:**\n- More factual responses grounded in specific knowledge sources\n- Reduced hallucinations\n- Ability to use private/custom knowledge bases\n- Real-time information access\n- Source attribution for transparency\n\n**Source:** AI Research: RAG Fundamentals",
    sources: ['3']
  },
  {
    id: 'q4',
    question: "How does MiroCortex implement vector databases?",
    answer: "MiroCortex implements vector databases for document storage and retrieval with several key components:\n\n**Architecture Components:**\n- Embedding models for converting documents to vector representations\n- Similarity scoring algorithms for matching queries to relevant content\n- Chunking strategies for optimal RAG performance\n- Efficient indexing for fast retrieval\n\n**Technical Details:**\n- Vector embeddings are stored with metadata linking to original documents\n- Multiple embedding models are evaluated for speed and accuracy\n- Chunking strategies balance context preservation with retrieval precision\n\n**Source:** MiroCortex Architecture: Vector Database Design",
    sources: ['4']
  },
  {
    id: 'q5',
    question: "Explain vector embeddings",
    answer: "Vector embeddings are numerical representations of data (text, images, etc.) in high-dimensional space where similar items are closer together.\n\n**Key Concepts:**\n- **High-dimensional space** - Typically 384, 768, or 1536 dimensions\n- **Semantic similarity** - Similar meaning = closer distance in vector space\n- **Mathematical representation** - Each dimension represents a learned feature\n\n**Applications in RAG:**\n- Document similarity and search\n- Semantic retrieval for contextual responses\n- Clustering related content\n- Dimensionality reduction for efficiency\n\n**Process:**\n1. Text is converted to tokens\n2. Tokens are processed by neural network\n3. Output is a dense vector representing semantic meaning\n\n**Source:** Vector Embeddings Explained",
    sources: ['8']
  },
  {
    id: 'q6',
    question: "What are document chunking strategies?",
    answer: "Document chunking strategies are methods for splitting documents into smaller pieces for RAG systems:\n\n**Key Strategies:**\n- **Fixed-size chunks** - Split documents at regular intervals\n- **Semantic boundaries** - Break at paragraph or sentence boundaries\n- **Overlap chunks** - Include overlapping content to preserve context\n- **Hierarchical chunks** - Multiple levels of granularity\n\n**Optimal Approaches:**\n- Chunk sizes balance context preservation with retrieval precision\n- Overlap strategies prevent important information from being split across chunks\n- Different document types may require different chunking approaches\n\n**Impact on RAG Performance:**\n- Smaller chunks provide more precise retrieval\n- Larger chunks preserve more context\n- Overlapping chunks reduce chance of missing relevant information\n\n**Source:** Document Chunking Strategies",
    sources: ['9']
  },
  {
    id: 'q7',
    question: "How do you evaluate RAG systems?",
    answer: "RAG system evaluation involves multiple metrics and methodologies:\n\n**Evaluation Metrics:**\n- **Retrieval Accuracy** - How often relevant documents are retrieved\n- **Response Relevance** - How well responses address the query\n- **Latency** - Time to retrieve and generate responses\n- **Hallucination Rate** - Frequency of incorrect information\n\n**Methodologies:**\n- Benchmark datasets with known answers\n- Human evaluation of response quality\n- Comparison with non-RAG approaches\n- A/B testing with real users\n\n**Key Considerations:**\n- Trade-offs between accuracy and speed\n- Domain-specific evaluation criteria\n- User satisfaction metrics\n\n**Source:** RAG Evaluation Metrics",
    sources: ['10']
  },
  {
    id: 'q8',
    question: "What are RAG interaction patterns?",
    answer: "RAG interaction patterns refer to how users engage with retrieval-augmented systems:\n\n**Common Patterns:**\n- **Direct Queries** - Specific questions seeking factual information\n- **Exploratory Queries** - Broad topics requiring synthesis of multiple sources\n- **Comparative Queries** - Comparisons between different concepts or documents\n- **Follow-up Queries** - Clarifications or deeper dives into previous responses\n\n**Best Practices:**\n- Query formulation techniques for optimal retrieval\n- Source attribution to maintain trust\n- Handling of retrieval uncertainty\n- Conversational flow management\n\n**User Experience Considerations:**\n- Clear indication of retrieved sources\n- Confidence indicators for response reliability\n- Options to explore related content\n\n**Source:** User Studies: RAG Interaction Patterns",
    sources: ['7']
  }
];
