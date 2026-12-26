/**
 * What the signed-in owner is doing: editing, or looking at the site as a
 * visitor would, and the last change they made with a way to take it back.
 *
 * @module admin
 */

/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useAdmin } from "@/hooks/useAdmin";

type Undo = () => Promise<void>;

interface Owner {
  isAdmin: boolean;
  /** True when edit controls should show. */
  editing: boolean;
  asVisitor: boolean;
  setAsVisitor: (on: boolean) => void;
  note: string;
  /** Reports a finished change. `undo` puts it back. */
  done: (note: string, undo?: Undo) => void;
  undo: (() => Promise<void>) | null;
}

const OwnerContext = createContext<Owner>({
  isAdmin: false, editing: false, asVisitor: false, setAsVisitor: () => {},
  note: "", done: () => {}, undo: null,
});

export function OwnerProvider({ children }: { children: ReactNode }) {
  const { isAdmin } = useAdmin();
  const [asVisitor, setAsVisitor] = useState(false);
  const [note, setNote] = useState("");
  const [back, setBack] = useState<{ run: Undo } | null>(null);

  const done = useCallback((text: string, undo?: Undo) => {
    setNote(text);
    setBack(undo ? { run: undo } : null);
  }, []);

  const value = useMemo<Owner>(() => ({
    isAdmin,
    editing: isAdmin && !asVisitor,
    asVisitor,
    setAsVisitor,
    note,
    done,
    undo: back
      ? async () => {
          setBack(null);
          setNote("Putting it back...");
          try {
            await back.run();
            setNote("Put back the way it was.");
          } catch (e) {
            setNote(e instanceof Error ? `Could not undo: ${e.message}` : "Could not undo that.");
          }
        }
      : null,
  }), [isAdmin, asVisitor, note, done, back]);

  return <OwnerContext.Provider value={value}>{children}</OwnerContext.Provider>;
}

export const useOwner = () => useContext(OwnerContext);
