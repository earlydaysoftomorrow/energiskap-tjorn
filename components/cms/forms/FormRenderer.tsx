"use client";

import { useState } from "react";
import type { FormField } from "@/lib/cms/blocks";
import { parseFormFields } from "@/lib/cms/blocks";

interface Props {
  formId: string;
  title: string;
  description: string;
  fields: unknown;
  successMessage: string;
}

export function FormRenderer({ formId, title, description, fields, successMessage }: Props) {
  const parsedFields: FormField[] = parseFormFields(fields);
  const [values, setValues] = useState<Record<string, string | string[] | boolean>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function setValue(id: string, v: string | string[] | boolean) {
    setValues((prev) => ({ ...prev, [id]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    // Missade obligatoriska?
    for (const f of parsedFields) {
      if (!f.required) continue;
      const v = values[f.id];
      if (v === undefined || v === "" || (Array.isArray(v) && v.length === 0) || v === false) {
        setError(`Fältet "${f.label}" är obligatoriskt.`);
        setBusy(false);
        return;
      }
    }
    // Hitta e-post och namn (för submitter_email/name)
    const submitterEmail =
      Object.entries(values).find(([id]) => parsedFields.find((f) => f.id === id)?.type === "email")?.[1];
    const submitterName =
      Object.entries(values).find(([id]) => {
        const f = parsedFields.find((ff) => ff.id === id);
        return f?.label.toLowerCase().includes("namn") || f?.label.toLowerCase().includes("name");
      })?.[1];

    try {
      const res = await fetch(`/api/forms/${formId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: values,
          submitter_email: typeof submitterEmail === "string" ? submitterEmail : null,
          submitter_name: typeof submitterName === "string" ? submitterName : null,
        }),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || "Något gick fel.");
      }
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kunde inte skicka in.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="bg-skin-forest text-skin-cream p-6 rounded-[18px]">
        <div className="font-serif text-xl font-semibold">Tack!</div>
        <p className="mt-2 opacity-90">{successMessage}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-7">
      <h3 className="font-serif text-2xl font-semibold text-skin-ink mb-1">{title}</h3>
      {description && <p className="text-skin-ink/80 mb-5">{description}</p>}

      <div className="flex flex-col gap-4">
        {parsedFields.map((f) => (
          <FieldRenderer key={f.id} field={f} value={values[f.id]} onChange={(v) => setValue(f.id, v)} />
        ))}
      </div>

      {error && (
        <div role="alert" className="mt-4 text-sm text-[#C76A3F] bg-[#C76A3F]/10 border border-[#C76A3F]/30 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="mt-6 flex items-center justify-end">
        <button type="submit" disabled={busy} className="site-btn">
          {busy ? "Skickar …" : "Skicka in anmälan"}
        </button>
      </div>
    </form>
  );
}

function FieldRenderer({
  field,
  value,
  onChange,
}: {
  field: FormField;
  value: string | string[] | boolean | undefined;
  onChange: (v: string | string[] | boolean) => void;
}) {
  const labelEl = (
    <span className="text-xs font-semibold text-skin-ink mb-1 block">
      {field.label}
      {field.required && <span className="text-[#C76A3F] ml-1">*</span>}
    </span>
  );
  const help = field.helpText ? <div className="mt-1 text-[11.5px] text-skin-muted">{field.helpText}</div> : null;
  const common =
    "w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40";

  if (field.type === "textarea") {
    return (
      <label className="block">
        {labelEl}
        <textarea rows={5} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} className={`${common} resize-y`} />
        {help}
      </label>
    );
  }
  if (field.type === "select") {
    return (
      <label className="block">
        {labelEl}
        <select value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} className={common}>
          <option value="">— Välj —</option>
          {(field.options ?? []).map((opt, i) => (
            <option key={i} value={opt}>{opt}</option>
          ))}
        </select>
        {help}
      </label>
    );
  }
  if (field.type === "radio") {
    return (
      <div>
        {labelEl}
        <div className="flex flex-col gap-1.5">
          {(field.options ?? []).map((opt, i) => (
            <label key={i} className="flex items-center gap-2 text-sm">
              <input type="radio" name={field.id} value={opt} checked={value === opt} onChange={() => onChange(opt)} />
              {opt}
            </label>
          ))}
        </div>
        {help}
      </div>
    );
  }
  if (field.type === "checkbox" && field.options) {
    const current = Array.isArray(value) ? value : [];
    return (
      <div>
        {labelEl}
        <div className="flex flex-col gap-1.5">
          {field.options.map((opt, i) => (
            <label key={i} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={current.includes(opt)}
                onChange={(e) => {
                  const next = e.target.checked ? [...current, opt] : current.filter((c) => c !== opt);
                  onChange(next);
                }}
              />
              {opt}
            </label>
          ))}
        </div>
        {help}
      </div>
    );
  }
  if (field.type === "checkbox") {
    return (
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} className="mt-1" />
        <span>{field.label}{field.required && <span className="text-[#C76A3F] ml-1">*</span>}</span>
      </label>
    );
  }
  const inputType = field.type === "number" ? "number" : field.type === "email" ? "email" : field.type === "tel" ? "tel" : "text";
  return (
    <label className="block">
      {labelEl}
      <input type={inputType} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} className={common} />
      {help}
    </label>
  );
}
