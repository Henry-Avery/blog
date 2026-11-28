// Central links and editorial data for the independent demo site.
export const channels = {
  docs: "https://docs.vllm.ai/projects/ascend/en/latest/index.html",
  repo: "https://github.com/vllm-project/vllm-ascend",
  issues: "https://github.com/vllm-project/vllm-ascend/issues",
  source: "https://github.com/henryavery12138-cpu/va-blog-demo",
  forum: "https://discuss.vllm.ai/c/hardware-support/vllm-ascend-support",
  slack: "https://slack.vllm.ai",
  meeting: "https://tinyurl.com/vllm-ascend-meeting",
};

export interface Event {
  title: string;
  start: string; // ISO 8601 with an explicit timezone, e.g. +08:00.
  location: string;
  summary: string;
  url: string;
}
export interface Session {
  title: string;
  date: string;
  speakers: string;
  summary: string;
  recording?: string;
  slides?: string;
}

// Publish only confirmed Ascend activities. An empty list renders an honest empty state.
export const events: Event[] = [];
export const sessions: Session[] = [];
