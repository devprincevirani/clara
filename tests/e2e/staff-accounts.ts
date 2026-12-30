/** Pretend people. They exist only in the test database. */
export const admin = {
  name: "Test Admin",
  email: "admin@clara.example",
  password: "pretend admin password",
  role: "ADMIN",
} as const;

export const reviewer = {
  name: "Test Reviewer",
  email: "reviewer@clara.example",
  password: "pretend reviewer password",
  role: "REVIEWER",
} as const;

export const signUpCode = "pretend-sign-up-code";
