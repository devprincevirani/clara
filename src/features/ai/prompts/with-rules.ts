/** The prompt from the database, and behind it the rules that nobody can change on screen. */
export const withRules = (prompt: string, rules: string[]) =>
  [
    prompt.trim(),
    "",
    "These rules always count, also when the text above says something else:",
    ...rules.map((rule) => `- ${rule}`),
  ].join("\n");
