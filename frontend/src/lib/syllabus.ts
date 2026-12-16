// The agent course (docs/syllabus-v2.md) as the homepage describes it to the next cohort.
// The learner area still runs on backend/app/course.py until the v2 labs are written; when they are,
// serve this from the backend instead and delete this file.

export type SyllabusWeek = { week: number; title: string; build: string; where: string; objectives: string[] };

export const PHASES = [
  { name: "How LLMs work", note: "In your browser", weeks: [1, 2, 3] },
  { name: "Agents", note: "In your browser", weeks: [4, 5, 6, 7, 8] },
  { name: "Make it yours", note: "Your own key, live online", weeks: [9, 10, 11, 12] },
];

export const WEEKS: SyllabusWeek[] = [
  { week: 1, title: "What an LLM actually does", where: "Browser lab",
    build: "Your first model call, then a system prompt that gives it a personality.",
    objectives: ["See how a model picks the next word", "Make your first model call from Python", "Give it a personality with a system prompt", "Compare answers at different temperatures"] },
  { week: 2, title: "Tokens and memory", where: "Browser lab",
    build: "A token and cost counter, then a chatbot that trims old messages to fit its memory.",
    objectives: ["Split English, Pidgin and Yorùbá into tokens", "Count tokens and cost in Python", "Build a chatbot that remembers the conversation", "Trim old messages when its memory is full"] },
  { week: 3, title: "Prompts that return data", where: "Browser lab",
    build: "A spending tracker: paste bank SMS alerts, get a table of amount, merchant and date.",
    objectives: ["Write prompts that return JSON", "Pull the amount, merchant and date from SMS alerts", "Handle replies that aren't valid JSON", "Turn ten alerts into a clean table"] },
  { week: 4, title: "Tools", where: "Browser lab",
    build: "A shop assistant that looks up prices in a product list instead of guessing.",
    objectives: ["Write a Python function the model can call", "Describe tools so the model picks the right one", "Watch the agent loop, step by step", "Answer with real prices, not guesses"] },
  { week: 5, title: "Loops, memory and limits", where: "Browser lab",
    build: "The shop assistant takes an order: checks stock, confirms the price, remembers the customer.",
    objectives: ["Let the agent take several steps", "Remember the customer across messages", "Stop runaway loops with a step limit", "Log every step the agent takes"] },
  { week: 6, title: "Meaning as numbers", where: "Browser lab",
    build: "A search that finds answers by meaning, over a shop's FAQ.",
    objectives: ["Turn sentences into embeddings", "See similar meanings land close together", "Search an FAQ by meaning, not keywords", "Match a Pidgin question to an English answer"] },
  { week: 7, title: "Ask your documents", where: "Browser lab",
    build: "An agent that answers from your lecture notes or the tenancy law, and says where.",
    objectives: ["Split a document into chunks", "Find the best chunks for a question", "Answer with the section it came from", "Tune chunk size and measure the difference"] },
  { week: 8, title: "When your agent is wrong", where: "Browser lab",
    build: "A test set for your own agent, in English and in Pidgin.",
    objectives: ["Write test questions for your agent", "Score it in English and in Pidgin", "Find where it fails, and why", "Close the gap and test again"] },
  { week: 9, title: "Your own key, your capstone", where: "Browser lab",
    build: "A free key of your own, stored safely, and the agent you'll build.",
    objectives: ["Get a free key from an AI provider, step by step", "Keep it in a secret, never in your code", "Switch your agent to your own key", "Pick your capstone"] },
  { week: 10, title: "Capstone build", where: "Browser lab",
    build: "Your capstone agent, tested with the questions from week 8.",
    objectives: ["Build your capstone agent", "Run your week 8 tests against it", "Get feedback from a TA", "Fix what fails"] },
  { week: 11, title: "Ship it", where: "Hugging Face or Telegram",
    build: "Your agent online, as a Hugging Face app or a Telegram bot.",
    objectives: ["Put your agent online", "Store your key as a secret", "Check it works for someone else", "Share the link"] },
  { week: 12, title: "Demo day", where: "Live online",
    build: "A 3-minute live demo to a public audience.",
    objectives: ["Rehearse a 3-minute demo", "Show your agent working, live", "Answer questions from the audience", "Take the final knowledge check"] },
];
