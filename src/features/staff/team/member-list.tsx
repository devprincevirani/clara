"use client";

import { useFormatter, useTranslations } from "next-intl";
import { unstable_rethrow } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Tag } from "@/components/ui/tag";
import type { StaffRole } from "@/generated/prisma/enums";
import { changeRole, removeMember } from "./actions";
import type { Member } from "./repository";
import styles from "./team.module.css";

/** What happened last, and with whom. */
type Said = { kind: StaffRole | "removed" | "failed"; member: Member };

type MemberListProps = {
  members: Member[];
  /** The id of the person who looks at the page. */
  me: string;
};

/** Everybody on the team, with what an admin can do. */
export function MemberList({ members, me }: MemberListProps) {
  const t = useTranslations("staff.team");
  const cancel = useTranslations("staff")("cancel");
  const format = useFormatter();
  const [said, setSaid] = useState<Said | null>(null);
  /** Goes up after every answer, so that the open question closes. */
  const [answers, setAnswers] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  // The pressed button is gone. The keyboard goes on at the same person, or at
  // the list when that person has left it.
  useEffect(() => {
    if (!said) return;
    const row = list.current?.querySelector(`[data-member="${said.member.id}"]`);
    (row?.querySelector("button") ?? list.current)?.focus({ preventScroll: true });
    // Admins stand first, so the person may have moved to another place.
    row?.scrollIntoView({ block: "nearest" });
  }, [said]);

  /** Says what really happened, also when nothing was changed. */
  const run = (member: Member, kind: Said["kind"], send: () => Promise<boolean>) =>
    async () => {
      let done = false;
      try {
        done = await send();
      } catch (error) {
        unstable_rethrow(error);
      }
      startTransition(() => {
        setSaid({ kind: done ? kind : "failed", member });
        setAnswers((count) => count + 1);
      });
    };

  return (
    <>
      {/* Always there, so that a screen reader hears every change. */}
      <p role="status" className={said ? styles.said : undefined}>
        {said ? t(`said.${said.kind}`, { name: said.member.name }) : null}
      </p>
      <ul ref={list} tabIndex={-1} aria-label={t("list")} className={styles.list}>
        {members.map((member) => {
          const { id, name, email, role, createdAt } = member;
          const next = role === "ADMIN" ? "REVIEWER" : "ADMIN";
          const make = next === "ADMIN" ? "makeAdmin" : "makeReviewer";
          return (
            <li key={id} data-member={id}>
              <div>
                <h2>{name}</h2>
                <p className="mt-2 text-lg text-ink-soft wrap-anywhere">{email}</p>
              </div>
              <p className={styles.facts}>
                <span className="inline-flex gap-1.5">
                  <Tag tone={role === "ADMIN" ? "strong" : "info"}>{t("role", { role })}</Tag>
                  {id === me ? <Tag>{t("you")}</Tag> : null}
                </span>
                <span>
                  {t("since", { date: format.dateTime(createdAt, { dateStyle: "long" }) })}
                </span>
              </p>
              {id === me ? (
                <p>{t("yourself")}</p>
              ) : (
                <div key={answers} role="group" aria-label={name} className={styles.buttons}>
                  <ConfirmButton
                    label={t(make)}
                    title={t(`${make}Title`, { name })}
                    body={t(`${make}Body`)}
                    cancel={cancel}
                    action={run(member, next, () => changeRole(id, next))}
                  />
                  <ConfirmButton
                    label={t("remove")}
                    title={t("removeTitle", { name })}
                    body={t("removeBody")}
                    cancel={cancel}
                    action={run(member, "removed", () => removeMember(id))}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
