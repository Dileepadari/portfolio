/**
 * What the owner sees above the contact form: letters, and pieces of work
 * people have asked for. A row opens in place to show the whole thing.
 *
 * @module contact
 */

import { useState, type ReactNode } from "react";
import { Ban, CheckCheck, ChevronDown, ChevronUp, Forward, Trash2 } from "lucide-react";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { Pick } from "@/components/Pick";
import { IconButton } from "@/components/home/Editable";
import type { ContactMessage, TaskRequest, useContactMessages, useTaskRequests } from "@/hooks/useManagement";
import { useOwner } from "@/hooks/useOwner";

const when = (date: string) => new Date(date).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const LETTER_STATE: Record<ContactMessage["status"], string> = { unread: "New", read: "Read", replied: "Answered" };
// "accepted" means it was taken on and is tracked in WorkOS from there.
const TASK_STATE: Record<TaskRequest["status"], string> = { pending: "New", accepted: "Sent to WorkOS", declined: "Declined" };
const HOW_SOON: Record<TaskRequest["priority"], string> = { low: "no hurry", medium: "soon", high: "urgent" };

function Row({ who, email, title, state, date, text, onOpen, children, more }: {
  who: string; email: string; title: string; state: string; date: string; text?: string;
  onOpen?: () => void; children: ReactNode; more?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <li className="pf-letter-row">
      <div>
        <p><b>{title}</b> <b className={state === "New" ? "pf-new" : "pf-quiet"}>{state}</b></p>
        <p>{who}, <a href={`mailto:${email}`}>{email}</a> <span className="pf-quiet">{when(date)}</span></p>
        {open ? <>{text && <p className="pf-letter-text">{text}</p>}{more}</> : text && <p className="pf-clamp-2">{text}</p>}
      </div>
      <span className="pf-row-acts">
        <IconButton icon={open ? ChevronUp : ChevronDown} label={open ? `Close ${title}` : `Read ${title}`} onClick={() => { if (!open) onOpen?.(); setOpen(!open); }} />
        {children}
      </span>
    </li>
  );
}

export function Inbox({ messages, requests }: { messages: ReturnType<typeof useContactMessages>; requests: ReturnType<typeof useTaskRequests> }) {
  const { done } = useOwner();
  const [filter, setFilter] = useState<"all" | ContactMessage["status"]>("all");
  const [deleting, setDeleting] = useState<{ what: string; run: () => Promise<void> } | null>(null);
  const act = (work: Promise<void>, note?: string) => { work.then(() => { if (note) done(note); }).catch((e: Error) => done(e.message)); };

  const letters = messages.data.filter((m) => filter === "all" || m.status === filter).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const tasks = [...requests.data].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="pf-inbox pf-inbox-page">
      <section>
        <div className="pf-inbox-head">
          <h2>Letters</h2>
          {messages.data.length > 0 && (
            <Pick label="Which letters" value={filter} onChange={(v) => setFilter(v as typeof filter)}
              options={[["all", `All ${messages.data.length}`], ["unread", "New"], ["read", "Read"], ["replied", "Answered"]]} />
          )}
        </div>
        {messages.error ? <p role="alert">Your letters did not load: {messages.error}</p>
          : messages.loading && !messages.data.length ? <p>Opening the letterbox...</p>
          : !letters.length ? <p>{messages.data.length ? "None of that kind." : "No letters yet."}</p> : (
            <ul>
              {letters.map((m) => (
                <Row key={m.id} who={m.name} email={m.email} title={m.subject} state={LETTER_STATE[m.status]} date={m.created_at} text={m.message}
                  onOpen={() => { if (m.status === "unread") act(messages.updateMessage(m.id, { status: "read" })); }}>
                  {m.status !== "replied" && <IconButton icon={CheckCheck} label={`Mark ${m.subject} as answered`} onClick={() => act(messages.updateMessage(m.id, { status: "replied" }), "Marked as answered.")} />}
                  <IconButton icon={Trash2} danger label={`Delete ${m.subject}`} onClick={() => setDeleting({ what: `the letter from ${m.name}`, run: () => messages.deleteMessage(m.id) })} />
                </Row>
              ))}
            </ul>
          )}
      </section>
      <section>
        <div className="pf-inbox-head"><h2>Work asked for</h2></div>
        {requests.error ? <p role="alert">The requests did not load: {requests.error}</p>
          : requests.loading && !tasks.length ? <p>Opening the letterbox...</p>
          : !tasks.length ? <p>Nobody has asked for anything yet.</p> : (
            <ul>
              {tasks.map((t) => (
                <Row key={t.id} who={t.requester_name} email={t.requester_email} title={t.title} state={TASK_STATE[t.status]} date={t.created_at} text={t.description}
                  more={(
                    <>
                      {t.additional_notes && <p className="pf-letter-text">{t.additional_notes}</p>}
                      <p>{[`For ${t.category}`, HOW_SOON[t.priority], t.due_date && `needed by ${t.due_date}${t.due_time ? ` ${t.due_time.slice(0, 5)}` : ""}`, t.estimated_duration && `about ${t.estimated_duration}`, t.budget && `budget ${t.budget}`].filter(Boolean).join(", ")}</p>
                    </>
                  )}>
                  {t.status === "pending" && <IconButton icon={Forward} solid label={`Mark ${t.title} as sent to WorkOS`} onClick={() => act(requests.updateTaskRequest(t.id, { status: "accepted" }), `${t.title} is marked as sent to WorkOS.`)} />}
                  {t.status === "pending" && <IconButton icon={Ban} label={`Decline ${t.title}`} onClick={() => act(requests.updateTaskRequest(t.id, { status: "declined" }), `${t.title} is declined.`)} />}
                  <IconButton icon={Trash2} danger label={`Delete ${t.title}`} onClick={() => setDeleting({ what: t.title, run: () => requests.deleteTaskRequest(t.id) })} />
                </Row>
              ))}
            </ul>
          )}
      </section>
      <ConfirmDelete what={deleting?.what} onCancel={() => setDeleting(null)} onConfirm={() => { if (deleting) act(deleting.run(), "Deleted."); setDeleting(null); }} />
    </div>
  );
}
