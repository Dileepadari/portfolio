/**
 * Writing to Dileep: the envelope from the home page, opened. A visitor sends a
 * letter or asks for a piece of work; the owner reads both here.
 *
 * @module contact
 */

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Inbox } from "@/components/ContactInbox";
import { Pick } from "@/components/Pick";
import { AddressLines } from "@/components/home/sections";
import { useToast } from "@/hooks/use-toast";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useContactMessages, useTaskRequests } from "@/hooks/useManagement";
import { useOwner } from "@/hooks/useOwner";
import { usePersonalInfo, useSiteSettings } from "@/hooks/usePortfolioData";
import { homeText } from "@/lib/homeContent";
import logoMark from "@/assets/logo-mark.png";

const LETTER = { name: "", email: "", subject: "", message: "" };
const TASK = {
  requester_name: "", requester_email: "", title: "", description: "", priority: "medium", category: "project",
  due_date: "", due_time: "", estimated_duration: "", budget: "", additional_notes: "",
};

type Input = ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;

export default function Contact() {
  useDocumentMeta(
    "Contact | Dileep Adari",
    "Get in touch about work, collaboration or a project."
  );
  const { data: info } = usePersonalInfo();
  const { settings } = useSiteSettings();
  const text = homeText(settings.home);
  const { editing } = useOwner();
  const { toast } = useToast();
  const messages = useContactMessages();
  const requests = useTaskRequests();
  const [kind, setKind] = useState<"letter" | "task">("letter");
  const [letter, setLetter] = useState(LETTER);
  const [task, setTask] = useState(TASK);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (kind === "letter") {
        const { error } = await messages.createMessage(letter);
        if (error) throw error;
        setLetter(LETTER);
      } else {
        const filled = Object.fromEntries(Object.entries(task).map(([k, v]) => [k, v.trim() || undefined]));
        await requests.createTaskRequest(filled as unknown as Parameters<typeof requests.createTaskRequest>[0]);
        setTask(TASK);
      }
      setSent(true);
    } catch {
      toast({ title: "That did not send", description: "Nothing you typed is lost. Try again in a moment.", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const L = (e: Input) => setLetter((old) => ({ ...old, [e.target.name]: e.target.value }));
  const T = (e: Input) => setTask((old) => ({ ...old, [e.target.name]: e.target.value }));

  return (
    <main className="pf pf-contact pf-fill">
      <div className="pf-wrap pf-page">
        {editing && <Inbox messages={messages} requests={requests} />}
        <div className="pf-envelope">
          <div className="pf-envelope-inside">
            <div className="pf-envelope-text">
              <h1>{text.letterTitle}</h1>
              {text.letterLine && <p>{text.letterLine}</p>}
            </div>
            <div className="pf-stamp"><img src={logoMark} alt="" /></div>

            {sent ? (
              <div className="pf-letter" role="status">
                <h2 className="pf-letter-done">It is in the post</h2>
                <p>Thank you. I will write back to the email you gave.</p>
                <button type="button" className="pf-btn" onClick={() => setSent(false)}>Write another</button>
              </div>
            ) : (
              <form className="pf-letter" onSubmit={send}>
                <div className="pf-pills" role="group" aria-label="What you are sending">
                  <button type="button" className="pf-pill" aria-pressed={kind === "letter"} onClick={() => setKind("letter")}>A letter</button>
                  <button type="button" className="pf-pill" aria-pressed={kind === "task"} onClick={() => setKind("task")}>A piece of work</button>
                </div>
                {kind === "letter" ? (
                  <div className="pf-form-grid">
                    <label className="pf-field"><span className="pf-label">Your name</span><input name="name" required value={letter.name} onChange={L} autoComplete="name" /></label>
                    <label className="pf-field"><span className="pf-label">Your email</span><input name="email" type="email" required value={letter.email} onChange={L} autoComplete="email" /></label>
                    <label className="pf-field pf-field-wide"><span className="pf-label">What it is about</span><input name="subject" required value={letter.subject} onChange={L} /></label>
                    <label className="pf-field pf-field-wide"><span className="pf-label">Your letter</span><textarea name="message" required rows={7} value={letter.message} onChange={L} /></label>
                  </div>
                ) : (
                  <div className="pf-form-grid">
                    <label className="pf-field"><span className="pf-label">Your name</span><input name="requester_name" required value={task.requester_name} onChange={T} autoComplete="name" /></label>
                    <label className="pf-field"><span className="pf-label">Your email</span><input name="requester_email" type="email" required value={task.requester_email} onChange={T} autoComplete="email" /></label>
                    <label className="pf-field pf-field-wide"><span className="pf-label">The work, in a few words</span><input name="title" required value={task.title} onChange={T} /></label>
                    <label className="pf-field pf-field-wide"><span className="pf-label">What you need, and how you will know it is done</span><textarea name="description" required rows={5} value={task.description} onChange={T} /></label>
                    <label className="pf-field"><span className="pf-label">What it is for</span>
                      <Pick value={task.category} onChange={(category) => setTask((old) => ({ ...old, category }))} options={[["project", "A project"], ["work", "Work"], ["academic", "Studies"], ["personal", "Personal"]]} /></label>
                    <label className="pf-field"><span className="pf-label">How soon</span>
                      <Pick value={task.priority} onChange={(priority) => setTask((old) => ({ ...old, priority }))} options={[["low", "No hurry"], ["medium", "Soon"], ["high", "Urgent"]]} /></label>
                    <label className="pf-field"><span className="pf-label">Needed by</span><input name="due_date" type="date" value={task.due_date} onChange={T} /></label>
                    <label className="pf-field"><span className="pf-label">At what time</span><input name="due_time" type="time" value={task.due_time} onChange={T} /></label>
                    <label className="pf-field"><span className="pf-label">How long it may take</span><input name="estimated_duration" value={task.estimated_duration} onChange={T} /></label>
                    <label className="pf-field"><span className="pf-label">Budget</span><input name="budget" value={task.budget} onChange={T} /></label>
                    <label className="pf-field pf-field-wide"><span className="pf-label">Anything else</span><textarea name="additional_notes" rows={3} value={task.additional_notes} onChange={T} /></label>
                  </div>
                )}
                <div className="pf-tools"><button type="submit" className="pf-cta" disabled={busy}>{busy ? "Sending..." : "Send it"}</button></div>
              </form>
            )}
            {info && <address className="pf-address"><AddressLines info={info} /></address>}
          </div>
        </div>
      </div>
    </main>
  );
}
