/** Name and links used across the whole app. Change them here only. */
export const site = {
  name: "Clara",
  /** A new day starts at midnight here. */
  timeZone: "Asia/Kolkata",
  links: {
    home: "/",
    check: "/scan/check",
    result: "/scan/result",
    about: "/about",
    privacy: "/privacy",
    terms: "/terms",
    staff: "/admin",
    staffLogin: "/admin/login",
    staffSignUp: "/admin/sign-up",
    /** Check one record, change it, or write a new one. */
    record: (slug: string) => `/admin/records/${slug}`,
    recordChange: (slug: string) => `/admin/records/${slug}/change`,
    recordNew: "/admin/records/new",
    unknownWords: "/admin/unknown",
    usage: "/admin/usage",
    team: "/admin/team",
    aiSettings: "/admin/ai",
    aiNew: "/admin/ai/new",
    aiPrompt: "/admin/ai/prompt",
    aiPlatform: (id: string) => `/admin/ai/${id}`,
  },
} as const;
