/** Name and links used across the whole app. Change them here only. */
export const site = {
  name: "Clara",
  links: {
    home: "/",
    scan: "/scan",
    scanType: "/scan/type",
    scanCheck: "/scan/check",
    result: "/scan/result",
    staff: "/admin",
    staffLogin: "/admin/login",
    staffSignUp: "/admin/sign-up",
    aiSettings: "/admin/ai",
    aiNew: "/admin/ai/new",
    aiPlatform: (id: string) => `/admin/ai/${id}`,
  },
} as const;
