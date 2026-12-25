"use client";

import { useOptimistic, useState, useTransition } from "react";
import { addMission, setMissionCompleted } from "@/app/(tabs)/today/actions";
import { Buddy } from "@/components/buddy";
import type { Mission } from "@/lib/missions";
import { buddyHello, cheer } from "@/lib/words";

export function MissionList({
  missions,
  name,
  hour,
  christmas,
}: {
  missions: Mission[];
  name: string | null;
  hour: number;
  christmas: boolean;
}) {
  const [shown, tick] = useOptimistic(missions, (list, change: { id: string; completed: boolean }) =>
    list.map((m) => (m.id === change.id ? { ...m, completed: change.completed } : m)),
  );
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [praise, setPraise] = useState("");
  const [error, setError] = useState("");
  const [busy, startSaving] = useTransition();

  const done = shown.filter((m) => m.completed).length;
  const all = shown.length > 0 && done === shown.length;
  const happy = praise || (done > 0 ? cheer(done, shown.length, name) : "");

  function toggle(id: string, completed: boolean) {
    const after = done + (completed ? 1 : -1);
    startSaving(async () => {
      setError("");
      tick({ id, completed });
      const result = await setMissionCompleted(id, completed);
      if (result.error) {
        setError(result.error);
        setPraise("");
      } else setPraise(completed ? cheer(after, shown.length, name) : "");
    });
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    startSaving(async () => {
      const result = await addMission(title, "habit");
      setError(result.error ?? "");
      if (result.error) return;
      setTitle("");
      setAdding(false);
    });
  }

  return (
    <>
    <div className="flex items-center gap-2">
      <Buddy mood={happy ? "cheer" : hour < 12 ? "morning" : "hello"} className="h-32 w-32" />
      {/* Stays in the page so screen readers hear what Biscuit says. */}
      <div role="status" aria-live="polite" className="flex-1">
        <p className={`rounded-3xl rounded-bl-md p-4 text-lg leading-snug font-semibold shadow-sm ${happy ? "bg-cheer" : "bg-white"}`}>
          {happy ? `${all ? "🎉 " : ""}${happy}` : buddyHello({ hour, name, christmas })}
        </p>
      </div>
    </div>

    <section className="space-y-3 rounded-3xl border border-line bg-surface p-4">
      <h2 className="text-xl font-bold">Today&apos;s list</h2>
      {shown.length > 0 && (
        <div>
          <p className="text-muted">
            {done} of {shown.length} done
          </p>
          <div className="mt-1 h-3 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(done / shown.length) * 100}%` }} />
          </div>
        </div>
      )}

      {shown.length === 0 && <p className="text-muted">Nothing on today&apos;s list yet. Add one small thing.</p>}

      <ul className="space-y-2">
        {shown.map((mission) => (
          <li key={mission.id}>
            <label className={`flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border-2 px-4 py-3 ${mission.completed ? "border-accent bg-cheer" : "border-line bg-white"}`}>
              <input
                type="checkbox"
                checked={mission.completed}
                onChange={(e) => toggle(mission.id, e.target.checked)}
                className="h-8 w-8 shrink-0 accent-accent"
              />
              <span className="private text-lg leading-snug">{mission.title}</span>
            </label>
          </li>
        ))}
      </ul>

      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}

      {adding ? (
        <form onSubmit={add} className="space-y-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            autoFocus
            aria-label="Something to do today"
            placeholder="Something small for today"
            className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => setAdding(false)} className="min-h-12 rounded-2xl border border-line bg-white px-5 font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="min-h-12 flex-1 rounded-2xl bg-accent font-semibold text-white disabled:opacity-60">
              Add it
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="min-h-12 w-full font-semibold text-accent">
          + Add something
        </button>
      )}
    </section>
    </>
  );
}
