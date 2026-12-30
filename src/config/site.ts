/** Name and links used across the whole app. Change them here only. */
export const site = {
  name: "Clara",
  links: {
    home: "/",
    check: "/scan/check",
    result: "/scan/result",
    staff: "/admin",
    staffLogin: "/admin/login",
    staffSignUp: "/admin/sign-up",
    /** Check one record, change it, or write a new one. */
    record: (slug: string) => `/admin/records/${slug}`,
    recordChange: (slug: string) => `/admin/records/${slug}/change`,
    recordNew: "/admin/records/new",
    unknownWords: "/admin/unknown",
    aiSettings: "/admin/ai",
    aiNew: "/admin/ai/new",
    aiPlatform: (id: string) => `/admin/ai/${id}`,
  },
} as const;
