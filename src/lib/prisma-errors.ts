import { Prisma } from "@/generated/prisma/client";

/** True when a value that must be unique is already in the database. */
export function isUniqueError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}
