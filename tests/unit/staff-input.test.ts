import { expect, it } from "vitest";
import { staffInput } from "@/features/staff/staff-input";

const person = {
  name: "New Person",
  email: "new@clara.example",
  password: "a long pretend password",
  role: "REVIEWER",
};

it.each([undefined, "", "admin", "OWNER"])(
  "makes no account with the role '%s'",
  (role) => {
    expect(staffInput.safeParse(person).success).toBe(true);
    expect(staffInput.safeParse({ ...person, role }).success).toBe(false);
  },
);
