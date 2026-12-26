/**
 * Saving the rows of one table from the home page, each with its own undo.
 *
 * @module admin
 */

import { useCallback } from "react";
import { adminApi } from "@/lib/adminApi";
import { moved, orderWrites, topOrder } from "@/lib/homeContent";
import { useOwner } from "@/hooks/useOwner";

interface Row {
  id: string;
  order_index: number;
}

/** Columns the database fills in, which it refuses to be given. */
const OWN = ["id", "created_at", "updated_at"];
const writable = (row: object) => Object.fromEntries(Object.entries(row).filter(([k]) => !OWN.includes(k)));

export function useRows<T extends Row>(table: string, rows: T[], refetch: () => Promise<void> | void) {
  const { done } = useOwner();

  const update = useCallback(async (row: T, patch: Partial<T>, note: string) => {
    const before = Object.fromEntries(Object.keys(patch).map((k) => [k, row[k as keyof T] ?? null]));
    await adminApi.update(table, row.id, patch);
    await refetch();
    done(note, async () => { await adminApi.update(table, row.id, before); await refetch(); });
  }, [table, refetch, done]);

  const insert = useCallback(async (row: object, note: string) => {
    const saved = await adminApi.insert<{ id?: string }>(table, { order_index: topOrder(rows), ...row });
    await refetch();
    const id = saved?.id;
    done(note, id ? async () => { await adminApi.remove(table, id); await refetch(); } : undefined);
  }, [table, rows, refetch, done]);

  const remove = useCallback(async (row: T, note: string) => {
    await adminApi.remove(table, row.id);
    await refetch();
    done(note, async () => { await adminApi.insert(table, writable(row)); await refetch(); });
  }, [table, refetch, done]);

  /** Swaps two rows of the list as it is shown. */
  const move = useCallback(async (from: number, to: number, note: string) => {
    const writes = orderWrites(moved(rows, from, to));
    const before = writes.map((w) => ({ id: w.id, order_index: rows.find((r) => r.id === w.id)!.order_index }));
    const put = async (all: typeof writes) => {
      for (const w of all) await adminApi.update(table, w.id, { order_index: w.order_index });
      await refetch();
    };
    await put(writes);
    done(note, () => put(before));
  }, [table, rows, refetch, done]);

  return { update, insert, remove, move };
}
