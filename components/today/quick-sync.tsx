"use client";

import { useState, useTransition } from "react";
import { saveDailySync } from "@/app/(tabs)/today/actions";
import type { SyncInput } from "@/lib/sync";
import { SAVED_CHEER } from "@/lib/words";

const field =
  "private w-full rounded-2xl border border-line bg-white px-3 py-2.5 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

const empty = { weight: "", sleep: "", steps: "", bp: "" };

type Logged = Partial<Record<"weight" | "sleep" | "steps" | "bp", string>>;

export function QuickSync({ logged, weightUnit }: { logged: Logged; weightUnit: "lb" | "kg" }) {
  const [values, setValues] = useState(empty);
  const [unit, setUnit] = useState(weightUnit);
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [saving, startSaving] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input: SyncInput = { ...values, weightUnit: unit };
    startSaving(async () => {
      const result = await saveDailySync(input);
      if (result.error) return setMessage({ error: result.error });
      setValues(empty);
      setMessage({ ok: SAVED_CHEER });
    });
  }

  const box = (key: keyof typeof empty, label: string, placeholder: string, inputMode: "decimal" | "numeric" | "text") => (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-muted">{label}</span>
      <input
        value={values[key]}
        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
        inputMode={inputMode}
        placeholder={placeholder}
        autoComplete="off"
        className={field}
      />
      <span className="block min-h-4 text-sm text-muted">
        {logged[key] && (
          <>
            Today: <span className="private inline-block">{logged[key]}</span>
          </>
        )}
      </span>
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-muted">Fill in any you like.</p>
        <select value={unit} onChange={(e) => setUnit(e.target.value === "kg" ? "kg" : "lb")} aria-label="Weight unit" className="rounded-xl border border-line bg-white px-2 py-1 text-sm">
          <option value="lb">lb</option>
          <option value="kg">kg</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        {box("weight", `Weight (${unit})`, unit, "decimal")}
        {box("sleep", "Sleep (hours)", "7.5", "decimal")}
        {box("steps", "Steps", "4000", "numeric")}
        {box("bp", "Blood pressure", "120/80", "text")}
      </div>
      {message.error && (
        <p role="alert" className="text-sm text-danger">
          {message.error}
        </p>
      )}
      {message.ok && (
        <p role="status" className="rounded-2xl bg-cheer p-3 text-center font-semibold">
          🎉 {message.ok}
        </p>
      )}
      <button type="submit" disabled={saving} className="w-full rounded-2xl bg-accent py-3 font-semibold text-white disabled:opacity-60">
        {saving ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
