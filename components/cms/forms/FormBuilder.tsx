"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  emptyField, parseFormFields,
  type FormDefinition, type FormField, type FormFieldType,
} from "@/lib/cms/blocks";

function slugify(s: string): string {
  return s
    .toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/å/g, "a").replace(/ä/g, "a").replace(/ö/g, "o")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

const FIELD_TYPE_LABEL: Record<FormFieldType, string> = {
  text: "Text",
  textarea: "Textyta",
  email: "E-post",
  tel: "Telefon",
  number: "Siffra",
  select: "Rullista",
  radio: "Radioknappar",
  checkbox: "Kryssruta",
};

interface Props {
  formId: string | null;
  onFormSaved: (formId: string) => void;
}

export function FormBuilder({ formId, onFormSaved }: Props) {
  const [loading, setLoading] = useState(formId !== null);
  const [form, setForm] = useState<FormDefinition>({
    id: "",
    slug: "",
    title: "Nytt formulär",
    description: "",
    fields: [emptyField("text"), emptyField("email")],
    notification_email: null,
    reply_subject: null,
    reply_body: null,
    success_message: "Tack för din anmälan! Vi återkommer så snart vi kan.",
  });
  const [titleTouched, setTitleTouched] = useState(formId !== null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!formId) return;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("forms")
        .select("id, slug, title, description, fields, notification_email, reply_subject, reply_body, success_message")
        .eq("id", formId)
        .maybeSingle();
      if (data) {
        setForm({
          id: data.id,
          slug: data.slug,
          title: data.title,
          description: data.description,
          fields: parseFormFields(data.fields),
          notification_email: data.notification_email,
          reply_subject: data.reply_subject,
          reply_body: data.reply_body,
          success_message: data.success_message,
        });
      }
      setLoading(false);
    })();
  }, [formId]);

  useEffect(() => {
    if (!titleTouched && !form.id) {
      setForm((f) => ({ ...f, slug: slugify(f.title) }));
    }
  }, [form.title, titleTouched, form.id]);

  async function save() {
    setBusy(true);
    setSaved(false);
    const supabase = createClient();
    const payload = {
      slug: form.slug || slugify(form.title) || `form-${Date.now().toString(36)}`,
      title: form.title,
      description: form.description,
      fields: form.fields,
      notification_email: form.notification_email,
      reply_subject: form.reply_subject,
      reply_body: form.reply_body,
      success_message: form.success_message,
    };
    if (form.id) {
      await supabase.from("forms").update(payload).eq("id", form.id);
      onFormSaved(form.id);
    } else {
      const { data, error } = await supabase.from("forms").insert(payload).select("id").single();
      if (!error && data) {
        setForm((f) => ({ ...f, id: data.id }));
        onFormSaved(data.id);
      }
    }
    setBusy(false);
    setSaved(true);
  }

  function updateField(idx: number, patch: Partial<FormField>) {
    setForm((f) => ({ ...f, fields: f.fields.map((x, i) => (i === idx ? { ...x, ...patch } : x)) }));
  }
  function removeField(idx: number) {
    setForm((f) => ({ ...f, fields: f.fields.filter((_, i) => i !== idx) }));
  }
  function addField(type: FormFieldType) {
    setForm((f) => ({ ...f, fields: [...f.fields, emptyField(type)] }));
  }
  function moveField(idx: number, dir: -1 | 1) {
    const to = idx + dir;
    if (to < 0 || to >= form.fields.length) return;
    setForm((f) => {
      const next = [...f.fields];
      [next[idx], next[to]] = [next[to], next[idx]];
      return { ...f, fields: next };
    });
  }

  if (loading) return <div className="text-sm text-skin-muted">Laddar formulär …</div>;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Formulärets titel</span>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">URL-slug</span>
          <input
            type="text"
            value={form.slug}
            onChange={(e) => { setForm((f) => ({ ...f, slug: e.target.value })); setTitleTouched(true); }}
            className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white font-mono text-sm"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-xs font-semibold text-skin-ink">Beskrivning</span>
        <textarea
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          rows={2}
          placeholder="Visas över formulärfälten."
          className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm resize-y"
        />
      </label>

      {/* Fält */}
      <div>
        <div className="text-xs font-semibold text-skin-muted uppercase tracking-[0.06em] mb-2">Fält</div>
        <div className="flex flex-col gap-3">
          {form.fields.map((field, i) => (
            <FieldEditor
              key={field.id}
              field={field}
              canUp={i > 0}
              canDown={i < form.fields.length - 1}
              onChange={(patch) => updateField(i, patch)}
              onRemove={() => removeField(i)}
              onUp={() => moveField(i, -1)}
              onDown={() => moveField(i, 1)}
            />
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 p-2 bg-skin-cream rounded-[12px] border border-skin-border">
          {(Object.keys(FIELD_TYPE_LABEL) as FormFieldType[]).map((t) => (
            <button key={t} type="button" onClick={() => addField(t)} className="px-2.5 py-1.5 bg-white border border-skin-border rounded-full text-[12px] font-semibold text-skin-ink hover:bg-skin-cream">
              + {FIELD_TYPE_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      {/* E-post & svar */}
      <div className="bg-skin-cream border border-skin-border rounded-[14px] p-4 flex flex-col gap-3">
        <div className="text-xs font-semibold text-skin-muted uppercase tracking-[0.06em]">Vad händer efter inlämning?</div>
        <label className="block">
          <span className="text-[11px] font-semibold text-skin-ink">E-post till (admin-notifikation)</span>
          <input
            type="email"
            value={form.notification_email ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, notification_email: e.target.value || null }))}
            placeholder="info@energiskap.se"
            className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[11px] font-semibold text-skin-ink">Svarsmail — ämne</span>
            <input
              type="text"
              value={form.reply_subject ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, reply_subject: e.target.value || null }))}
              placeholder="Vi har tagit emot din anmälan"
              className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-skin-ink">Bekräftelsetext på sajten</span>
            <input
              type="text"
              value={form.success_message}
              onChange={(e) => setForm((f) => ({ ...f, success_message: e.target.value }))}
              className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm"
            />
          </label>
        </div>
        <label className="block">
          <span className="text-[11px] font-semibold text-skin-ink">Svarsmail — innehåll</span>
          <textarea
            value={form.reply_body ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, reply_body: e.target.value || null }))}
            rows={4}
            placeholder="Hej och tack för din anmälan!\n\nVi återkommer så snart vi kan.\n\n/ Energiskap Tjörn"
            className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm resize-y"
          />
          <span className="text-[11px] text-skin-muted mt-1 block">
            Bekräftelsemail skickas till den e-post­adress som anmälaren angav i formuläret.
          </span>
        </label>
      </div>

      <div className="flex items-center justify-end gap-2">
        {saved && !busy && <span className="text-[12px] text-skin-forest">Sparat.</span>}
        <button type="button" onClick={save} disabled={busy} className="site-btn">
          {busy ? "Sparar …" : form.id ? "Spara ändringar" : "Skapa formulär"}
        </button>
      </div>
    </div>
  );
}

function FieldEditor({
  field, canUp, canDown,
  onChange, onRemove, onUp, onDown,
}: {
  field: FormField;
  canUp: boolean;
  canDown: boolean;
  onChange: (p: Partial<FormField>) => void;
  onRemove: () => void;
  onUp: () => void;
  onDown: () => void;
}) {
  return (
    <div className="bg-white border border-skin-border rounded-[12px] p-3 flex flex-col gap-2">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[10px] font-semibold text-skin-muted uppercase tracking-[0.06em] px-2 py-0.5 bg-skin-cream rounded-full">
          {FIELD_TYPE_LABEL[field.type]}
        </span>
        <input
          type="text"
          value={field.label}
          onChange={(e) => onChange({ label: e.target.value })}
          placeholder="Etikett (ex. 'Namn')"
          className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-skin-border bg-white text-sm font-semibold"
        />
        <label className="flex items-center gap-1.5 text-[11.5px] text-skin-ink font-semibold">
          <input type="checkbox" checked={field.required} onChange={(e) => onChange({ required: e.target.checked })} />
          Obligatoriskt
        </label>
        <div className="flex items-center gap-0.5">
          <button type="button" onClick={onUp} disabled={!canUp} aria-label="Upp" className="w-6 h-6 text-sm rounded-full hover:bg-skin-cream disabled:opacity-30">↑</button>
          <button type="button" onClick={onDown} disabled={!canDown} aria-label="Ner" className="w-6 h-6 text-sm rounded-full hover:bg-skin-cream disabled:opacity-30">↓</button>
          <button type="button" onClick={onRemove} aria-label="Ta bort" className="w-6 h-6 text-sm rounded-full hover:bg-skin-cream">×</button>
        </div>
      </div>

      {(field.type === "text" || field.type === "textarea" || field.type === "email" || field.type === "tel" || field.type === "number") && (
        <input
          type="text"
          value={field.placeholder ?? ""}
          onChange={(e) => onChange({ placeholder: e.target.value || undefined })}
          placeholder="Platshållartext (valfritt)"
          className="px-2.5 py-1.5 rounded-lg border border-skin-border bg-white text-xs"
        />
      )}

      {(field.type === "select" || field.type === "radio" || field.type === "checkbox") && (
        <OptionsEditor options={field.options ?? []} onChange={(o) => onChange({ options: o })} />
      )}

      <input
        type="text"
        value={field.helpText ?? ""}
        onChange={(e) => onChange({ helpText: e.target.value || undefined })}
        placeholder="Hjälptext (valfritt)"
        className="px-2.5 py-1.5 rounded-lg border border-skin-border bg-white text-xs"
      />
    </div>
  );
}

function OptionsEditor({ options, onChange }: { options: string[]; onChange: (next: string[]) => void }) {
  return (
    <div className="flex flex-col gap-1.5 bg-skin-cream rounded-[10px] p-2">
      <div className="text-[10.5px] font-semibold text-skin-muted uppercase tracking-[0.06em] mb-0.5">Alternativ</div>
      {options.map((opt, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <input
            type="text"
            value={opt}
            onChange={(e) => {
              const next = [...options];
              next[i] = e.target.value;
              onChange(next);
            }}
            className="flex-1 px-2.5 py-1 rounded-md border border-skin-border bg-white text-xs"
          />
          <button type="button" onClick={() => onChange(options.filter((_, idx) => idx !== i))} aria-label="Ta bort alternativ" className="w-6 h-6 text-sm rounded-full hover:bg-white">×</button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...options, `Alternativ ${options.length + 1}`])}
        className="self-start inline-flex items-center gap-1 text-[11.5px] font-semibold text-skin-ink underline underline-offset-2"
      >
        + Lägg till alternativ
      </button>
    </div>
  );
}
