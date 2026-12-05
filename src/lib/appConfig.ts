export const themes = {
  "paper-light": "Paper Light",
  "terminal-dark": "Terminal Dark",
  "tactile-pop": "Tactile Pop",
  "editorial-warm": "Editorial Warm",
  "midnight-indigo": "Midnight Indigo",
} as const;

export type Theme = keyof typeof themes;

export const APP_CONFIG = {
  APP_ID: "67",
  APP_SLUG: "gitgraph",
  APP_NAME: "Git Branch & Rebase Visualizer",
  APP_SHORT_NAME: "GitGraph",
  APP_TAGLINE: "Execute git commit, branch, merge, rebase, cherry-pick, and reset on a live interactive commit DAG.",
  CATEGORY: "study",
  DEFAULT_THEME: "terminal-dark" as Theme,
};
