import { afterAll, beforeEach, expect, it } from "vitest";
import { limits } from "@/config/limits";
import {
  countList,
  countPhoto,
  forgetOldCounts,
  loadPhotoDay,
  loadPhotoLimits,
  savePhotoLimits,
} from "@/features/scan/photo-limit";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();
beforeEach(async () => {
  await db.attemptCount.deleteMany();
  await db.appSettings.deleteMany();
});
afterAll(async () => {
  await db.appSettings.deleteMany();
  await db.attemptCount.deleteMany();
  await db.$disconnect();
});

const secret = "pretend secret";
const anna = { id: "anna", address: "203.0.113.7" };
const send = (visitor = anna, now?: Date) => countPhoto(db, secret, visitor, now);
const several = async (count: number, visitor = anna) => {
  for (let i = 0; i < count; i++) await send(visitor);
};

it("uses our own numbers until an admin sets others", async () => {
  const { visitor, site } = limits.photosPerDay;
  expect(await loadPhotoLimits(db)).toEqual({ photosPerVisitor: visitor, photosPerDay: site });
  await savePhotoLimits(db, { photosPerVisitor: 3, photosPerDay: 7 });
  await savePhotoLimits(db, { photosPerVisitor: 4, photosPerDay: 9 });
  expect(await loadPhotoLimits(db)).toEqual({ photosPerVisitor: 4, photosPerDay: 9 });
});

it("lets a visitor send 20 photos, and refuses number 21", async () => {
  for (let photo = 1; photo <= 20; photo++) expect(await send()).toBeNull();
  expect(await send()).toEqual({ status: "visitorLimit", max: 20 });
  // Somebody else behind the same internet address can go on.
  expect(await send({ ...anna, id: "ben" })).toBeNull();
});

it("starts at 0 on the next day, at midnight in India", async () => {
  await savePhotoLimits(db, { photosPerVisitor: 1, photosPerDay: 1 });
  // 23:59 and 00:00 in India.
  const evening = new Date("2027-01-01T18:29:00Z");
  const midnight = new Date("2027-01-01T18:30:00Z");
  expect(await send(anna, evening)).toBeNull();
  expect(await send(anna, evening)).toEqual({ status: "unavailable" });
  expect((await loadPhotoDay(db, evening)).isFull).toBe(true);
  expect((await loadPhotoDay(db, midnight)).isFull).toBe(false);
  expect(await send(anna, midnight)).toBeNull();
});

it("does not let many photos at the same moment pass", async () => {
  await savePhotoLimits(db, { photosPerVisitor: 5, photosPerDay: 100 });
  const answers = await Promise.all(Array.from({ length: 30 }, () => send()));
  expect(answers.filter((answer) => answer === null)).toHaveLength(5);

  await savePhotoLimits(db, { photosPerVisitor: 5, photosPerDay: 12 });
  const others = await Promise.all(
    Array.from({ length: 30 }, (_, i) => send({ id: `v${i}`, address: `198.51.100.${i}` })),
  );
  expect(others.filter((answer) => answer === null)).toHaveLength(12 - 5);
});

it("stops somebody who deletes the cookie each time", async () => {
  await savePhotoLimits(db, { photosPerVisitor: 2, photosPerDay: 1000 });
  const answers = [];
  for (let i = 0; i < 12; i++) answers.push(await send({ ...anna, id: `new-${i}` }));
  expect(answers.filter((answer) => answer === null)).toHaveLength(
    2 * limits.visitorsPerAddress,
  );
  expect(answers.at(-1)).toEqual({ status: "addressLimit" });
});

it("does not count a refused photo for the site", async () => {
  await savePhotoLimits(db, { photosPerVisitor: 1, photosPerDay: 3 });
  await several(20);
  expect((await loadPhotoDay(db)).isFull).toBe(false);
  expect(await send({ id: "ben", address: "198.51.100.1" })).toBeNull();
  expect(await send({ id: "cleo", address: "198.51.100.2" })).toBeNull();
  expect((await loadPhotoDay(db)).isFull).toBe(true);
});

it("reads no photo when the limit is 0", async () => {
  await savePhotoLimits(db, { photosPerVisitor: 1, photosPerDay: 0 });
  expect(await send()).toEqual({ status: "unavailable" });
});

it("stores no address, and deletes old counts", async () => {
  await send();
  await countList(db, secret, anna.address);
  await db.attemptCount.create({ data: { key: "sign-up", count: 1, startedAt: new Date(0) } });
  const keys = (await db.attemptCount.findMany()).map(({ key }) => key);
  expect(keys.join(" ")).not.toMatch(/203\.0|anna/);

  await forgetOldCounts(db);
  expect(await db.attemptCount.count()).toBe(keys.length);
  await forgetOldCounts(db, new Date(Date.now() + 25 * 60 * 60_000));
  // Other counts have a time of their own.
  expect(await db.attemptCount.findMany()).toMatchObject([{ key: "sign-up" }]);
});

it("stops noting unknown words after many lists", async () => {
  const answers = [];
  for (let i = 0; i <= limits.listsPerAddress; i++) {
    answers.push(await countList(db, secret, anna.address));
  }
  expect(answers.filter(Boolean)).toHaveLength(limits.listsPerAddress);
  expect(answers.at(-1)).toBe(false);
});
