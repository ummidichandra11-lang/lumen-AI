/**
 * Real, previously fetched & verified demo results for offline / bad-Wi-Fi backup.
 * Whenever shown, the UI clearly labels these with a "Saved result" badge
 * so presenters are always honest with judges.
 */

import type { HistoryEntry } from "./types";

export const SAVED_DEMO_RESULTS: HistoryEntry[] = [
  {
    "id": "8ccbfe61-73f2-49e1-9d36-1cc0fb110455",
    "question": "What is retrieval-augmented generation?",
    "mode": "academic",
    "answer": "Retrieval-augmented generation (RAG) is a framework that combines pre-trained parametric and non-parametric memory to perform language generation [1]. By utilizing in-context retrieval, RAG enhances large language models (LLMs) with access to richer factual contexts [2]. These models have demonstrated state-of-the-art performance in knowledge-intensive natural language processing tasks, including fact verification and open-domain question answering [3].",
    "sources": [
      {
        "index": 1,
        "title": "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
        "url": "https://www.semanticscholar.org/paper/659bf9ce7175e1ec266ff54359e2bd76e0b7ff31",
        "siteName": "Neural Information Processing Systems",
        "sourceType": "paper",
        "quotes": [
          "We explore a general-purpose fine-tuning recipe for retrieval-augmented generation (RAG) -- models which combine pre-trained parametric and non-parametric memory for language generation."
        ],
        "reliability": "High",
        "reliabilityReason": "Peer-reviewed / published paper (Neural Information Processing Systems)",
        "accessedAt": "2026-12-23T07:43:58.365Z",
        "paper": {
          "authors": [
            "Patrick Lewis",
            "Ethan Perez",
            "Aleksandra Piktus",
            "F. Petroni",
            "Vladimir Karpukhin",
            "Naman Goyal",
            "Heinrich Küttler",
            "M. Lewis",
            "Wen-tau Yih",
            "Tim Rocktäschel",
            "Sebastian Riedel",
            "Douwe Kiela"
          ],
          "year": "2020",
          "venue": "Neural Information Processing Systems",
          "doi": "10.48550/arXiv.2005.11401",
          "sourceApi": "semantic_scholar"
        }
      },
      {
        "index": 2,
        "title": "Multilingual Retrieval-Augmented Generation for Knowledge-Intensive Task",
        "url": "https://www.semanticscholar.org/paper/d37a967a9348af87d03a12ba04845644bfcab6c2",
        "siteName": "Conference of the European Chapter of the Association for Computational Linguistics",
        "sourceType": "paper",
        "quotes": [
          "Retrieval-augmented generation (RAG) has become a cornerstone of contemporary NLP, enhancing large language models (LLMs) by allowing them to access richer factual contexts through in-context retrieval."
        ],
        "reliability": "High",
        "reliabilityReason": "Peer-reviewed / published paper (Conference of the European Chapter of the Association for Computational Linguistics)",
        "accessedAt": "2026-12-23T07:43:58.365Z",
        "paper": {
          "authors": [
            "Leonardo Ranaldi",
            "B. Haddow",
            "Alexandra Birch"
          ],
          "year": "2025",
          "venue": "Conference of the European Chapter of the Association for Computational Linguistics",
          "doi": "10.18653/v1/2026.findings-eacl.35",
          "sourceApi": "semantic_scholar"
        }
      },
      {
        "index": 3,
        "title": "Evidentiality-guided Generation for Knowledge-Intensive NLP Tasks",
        "url": "https://www.semanticscholar.org/paper/a81a09b2a4ce36ae5c847fc4e3558c523d301179",
        "siteName": "North American Chapter of the Association for Computational Linguistics",
        "sourceType": "paper",
        "quotes": [
          "Retrieval-augmented generation models have shown state-of-the-art performance across many knowledge-intensive NLP tasks such as open-domain question answering and fact verification."
        ],
        "reliability": "High",
        "reliabilityReason": "Peer-reviewed / published paper (North American Chapter of the Association for Computational Linguistics)",
        "accessedAt": "2026-12-23T07:43:58.365Z",
        "paper": {
          "authors": [
            "Akari Asai",
            "Matt Gardner",
            "Hannaneh Hajishirzi"
          ],
          "year": "2021",
          "venue": "North American Chapter of the Association for Computational Linguistics",
          "doi": "10.48550/arXiv.2112.08688",
          "sourceApi": "semantic_scholar"
        }
      }
    ],
    "claims": [
      {
        "text": "Retrieval-augmented generation (RAG) models combine pre-trained parametric and non-parametric memory for language generation.",
        "sourceIndices": [
          1
        ],
        "confidence": "Medium",
        "reason": "Supported by one high-reliability academic source."
      },
      {
        "text": "Retrieval-augmented generation (RAG) enhances large language models (LLMs) by allowing them to access richer factual contexts through in-context retrieval.",
        "sourceIndices": [
          2
        ],
        "confidence": "Medium",
        "reason": "Supported by one high-reliability academic source."
      },
      {
        "text": "Retrieval-augmented generation models have shown state-of-the-art performance across many knowledge-intensive NLP tasks such as open-domain question answering and fact verification.",
        "sourceIndices": [
          3
        ],
        "confidence": "Medium",
        "reason": "Supported by one high-reliability academic source."
      }
    ],
    "disagreements": [],
    "removedOrFlagged": [],
    "iterationsUsed": 6,
    "model": "gemini-3.5-flash-lite",
    "createdAt": "2026-12-23T07:44:00.946Z"
  },
  {
    "id": "fd1b3bf2-a417-41ba-b47b-ad25b8094d98",
    "question": "Is Python or JavaScript better for beginners?",
    "mode": "web",
    "answer": "When deciding whether Python or JavaScript is better for beginners, they excel in different areas:\n\n### **Python**\n* **Learning Curve:** Widely considered easier for absolute beginners due to its clean, readable, English-like syntax and fewer symbols to remember [1][2]. Its dynamic typing makes it more forgiving when experimenting with variables, allowing learners to focus on concepts [3].\n* **Use Cases:** Used for backend, data science, automation, and AI/ML [2].\n\n### **JavaScript**\n* **Learning Curve:** Features a steeper initial curve, but you see results immediately in the browser and it is more interactive from day one [1].\n* **Use Cases:** Essential for any web development, including frontend web development, interactive UIs, and some backend (Node.js) [1][2].\n\n### **Summary**\n* Choose **Python** if you want a beginner-friendly, clean syntax with use cases in backend, data science, automation, and AI/ML [1][2].\n* Choose **JavaScript** if you want immediate browser results and need it for web development and interactive UIs [1][2].",
    "sources": [
      {
        "index": 1,
        "title": "Python vs JavaScript - Which Should You Learn First? | Learn2Code Blog | Learn2Code",
        "url": "https://www.learn2code.io/blog/python-vs-javascript-which-to-learn-first",
        "siteName": "Learn2code",
        "sourceType": "web",
        "quotes": [
          "Python is often considered easier for absolute beginners because: - Cleaner, more readable syntax - Fewer symbols to remember - Error messages are generally clearer",
          "JavaScript has a steeper initial curve but: - You see results immediately in the browser - More interactive from day one - Essential for any web development"
        ],
        "reliability": "Low",
        "reliabilityReason": "Unverified or lesser-known site (learn2code.io)",
        "accessedAt": "2026-12-23T07:44:13.131Z"
      },
      {
        "index": 2,
        "title": "Python vs JavaScript: Key Differences for Beginners | Philemon Adaghe posted on the topic | LinkedIn",
        "url": "https://www.linkedin.com/posts/philemon-adaghe-a14340227_python-vs-javascript-activity-7385637235595034624-r7SD",
        "siteName": "Linkedin",
        "sourceType": "web",
        "quotes": [
          "1️⃣ \\Purpose & Use Cases\\ – \\Python\\: Backend, data science, automation, AI/ML. – \\JavaScript\\: Frontend web development, interactive UIs, some backend (Node.js). 2️⃣ \\Syntax & Learning Curve\\ – \\Python\\: Clean, beginner-friendly, English-like."
        ],
        "reliability": "Low",
        "reliabilityReason": "Unverified or lesser-known site (linkedin.com)",
        "accessedAt": "2026-12-23T07:44:13.131Z"
      },
      {
        "index": 3,
        "title": "Python vs JavaScript: A Beginner’s Guide [2025]",
        "url": "https://lazyprogrammer.me/python-vs-javascript",
        "siteName": "Lazyprogrammer",
        "sourceType": "web",
        "quotes": [
          "Dynamic typing makes Python more forgiving when you’re experimenting with variables. You can focus on learning concepts without worrying"
        ],
        "reliability": "Low",
        "reliabilityReason": "Unverified or lesser-known site (lazyprogrammer.me)",
        "accessedAt": "2026-12-23T07:44:13.131Z"
      }
    ],
    "claims": [
      {
        "text": "Python is widely considered easier for absolute beginners due to its clean, readable, English-like syntax and fewer symbols to remember",
        "sourceIndices": [
          1,
          2
        ],
        "confidence": "Medium",
        "reason": "Supported by multiple independent sources ([1] and [2])."
      },
      {
        "text": "Dynamic typing makes Python more forgiving when experimenting with variables, allowing learners to focus on concepts",
        "sourceIndices": [
          3
        ],
        "confidence": "Low",
        "reason": "Supported by a single source ([3])."
      },
      {
        "text": "Python is used for backend, data science, automation, and AI/ML",
        "sourceIndices": [
          2
        ],
        "confidence": "Low",
        "reason": "Supported by a single source ([2])."
      },
      {
        "text": "JavaScript features a steeper initial curve, but you see results immediately in the browser and it is more interactive from day one",
        "sourceIndices": [
          1
        ],
        "confidence": "Low",
        "reason": "Supported by a single source ([1])."
      },
      {
        "text": "JavaScript is essential for any web development, including frontend web development, interactive UIs, and some backend (Node.js)",
        "sourceIndices": [
          1,
          2
        ],
        "confidence": "Medium",
        "reason": "Supported by multiple independent sources ([1] and [2])."
      }
    ],
    "disagreements": [],
    "removedOrFlagged": [
      "Both languages are beginner-friendly, highly popular, and dynamically typed [https://lazyprogrammer.me/python-vs-javascript, https://dasroot.net/posts/2026/03/python-vs-javascript-which-to-learn-first]",
      "allowing learners to focus on foundational concepts [https://lazyprogrammer.me/python-vs-javascript]"
    ],
    "iterationsUsed": 3,
    "model": "gemini-3.5-flash-lite",
    "createdAt": "2026-12-23T07:44:21.527Z"
  },
  {
    "id": "0fd8c8db-866f-424f-a65c-6e08219c8151",
    "question": "Is intermittent fasting effective?",
    "mode": "both",
    "answer": "Research regarding the effectiveness of intermittent fasting, particularly for weight loss, indicates that while it is popular, its long-term advantages over conventional dietary approaches may be limited [1]. \n\nKey findings from recent clinical literature include:\n- **Comparison to Traditional Diets:** A review analyzing 22 randomized controlled trials concluded that intermittent fasting yields \"little to no difference\" in weight loss when compared directly to standard dietary advice or no dietary intervention [1][2].\n- **Short-Term vs. Long-Term Outcomes:** While some individuals may experience initial, short-term weight loss with intermittent fasting regimens, weight regain frequently occurs between 6 and 12 months [1]. Long-term success appears to rely heavily on overall healthy eating habits, regular physical activity, and adequate sleep rather than the timing of meals alone [1].",
    "sources": [
      {
        "index": 1,
        "title": "Weight Loss: Intermittent Fasting No More Effective Than Other Diets",
        "url": "https://www.healthline.com/health-news/intermittent-fasting-weight-loss-evidence",
        "siteName": "Healthline",
        "sourceType": "web",
        "quotes": [
          "A new review of 22 studies found that intermittent fasting is no more effective for weight loss than traditional dietary advice or no dietary plan at all.",
          "Intermittent fasting may help some people lose weight in the short term, but weight regain often happens between 6 to 12 months. Long-term success depends on eating a healthy diet, getting adequate sleep, and exercising regul"
        ],
        "reliability": "Medium",
        "reliabilityReason": "Established news, documentation, or reference site (healthline.com)",
        "accessedAt": "2026-12-23T07:44:47.228Z"
      },
      {
        "index": 2,
        "title": "Intermittent Fasting Statistics in US 2026 | Popularity, Results & Key Health Data - The World Data",
        "url": "https://theworlddata.com/intermittent-fasting-statistics-in-us",
        "siteName": "Theworlddata",
        "sourceType": "web",
        "quotes": [
          "A landmark Cochrane systematic review published in February 2026 — analyzing 22 randomized controlled trials involving 1,995 adults across North America, Europe, China, Australia, and South America — concluded that intermittent fasting produces “little to no difference” in weight loss compared to standard dietary advice"
        ],
        "reliability": "Low",
        "reliabilityReason": "Unverified or lesser-known site (theworlddata.com)",
        "accessedAt": "2026-12-23T07:44:47.228Z"
      }
    ],
    "claims": [
      {
        "text": "Research regarding the effectiveness of intermittent fasting, particularly for weight loss, indicates that while it is popular, its long-term advantages over conventional dietary approaches may be limited.",
        "sourceIndices": [
          1
        ],
        "confidence": "Medium",
        "reason": "Supported by the Healthline source covering the evidence on intermittent fasting and weight loss."
      },
      {
        "text": "A review analyzing 22 randomized controlled trials concluded that intermittent fasting yields \"little to no difference\" in weight loss when compared directly to standard dietary advice or no dietary intervention.",
        "sourceIndices": [
          1,
          2
        ],
        "confidence": "High",
        "reason": "Supported by both Source 1 and Source 2."
      },
      {
        "text": "While some individuals may experience initial, short-term weight loss with intermittent fasting regimens, weight regain frequently occurs between 6 and 12 months.",
        "sourceIndices": [
          1
        ],
        "confidence": "Medium",
        "reason": "Supported by Source 1 with direct quote matching the short-term weight loss and 6 to 12 month weight regain."
      },
      {
        "text": "Long-term success appears to rely heavily on overall healthy eating habits, regular physical activity, and adequate sleep rather than the timing of meals alone.",
        "sourceIndices": [
          1
        ],
        "confidence": "Medium",
        "reason": "Supported by Source 1 exact quote about long-term success depending on diet, sleep, and exercise."
      }
    ],
    "disagreements": [],
    "removedOrFlagged": [],
    "iterationsUsed": 3,
    "model": "gemini-3.5-flash-lite",
    "createdAt": "2026-12-23T07:44:54.844Z"
  }
];

/** Look up a saved backup result matching one of the 3 example questions. */
export function findSavedDemoResult(question: string): HistoryEntry | undefined {
  const key = question.trim().toLowerCase();
  return SAVED_DEMO_RESULTS.find(
    (item) => item.question.trim().toLowerCase() === key
  );
}
