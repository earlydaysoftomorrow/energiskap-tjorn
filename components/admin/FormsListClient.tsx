"use client";

import { useState } from "react";
import Link from "next/link";
import { FormBuilder } from "@/components/cms/forms/FormBuilder";

interface Row {
  id: string;
  slug: string;
  title: string;
  notification_email: string | null;
  updated_at: string;
  submission_count: number;
}

interface Props {
  initial: Row[];
}

export function FormsListClient({ initial }: Props) {
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  if (showBuilder || editingId) {
    return (
      <div className="bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-xl font-semibold text-skin-ink">
            {editingId ? "Redigera formulär" : "Nytt formulär"}
          </h2>
          <button
            onClick={() => { setShowBuilder(false); setEditingId(null); }}
            className="text-[12px] text-skin-muted underline underline-offset-2"
          >
            Tillbaka till listan
          </button>
        </div>
        <FormBuilder
          formId={editingId}
          onFormSaved={() => {
            // Stanna i editorn så användaren kan fortsätta tweaka
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end">
        <button onClick={() => setShowBuilder(true)} className="site-btn">
          + Nytt formulär
        </button>
      </div>

      {initial.length === 0 ? (
        <div className="py-12 text-center text-skin-muted">
          Inga formulär än. Klicka på »Nytt formulär« för att skapa ett.
        </div>
      ) : (
        <ul className="divide-y divide-skin-border bg-skin-surface border border-skin-border rounded-[18px] overflow-hidden">
          {initial.map((f) => (
            <li key={f.id} className="p-4 md:p-5 flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-0">
                <button onClick={() => setEditingId(f.id)} className="font-serif text-[18px] font-semibold text-skin-ink hover:underline underline-offset-2 text-left">
                  {f.title}
                </button>
                <div className="text-[11.5px] text-skin-muted font-mono mt-0.5">/{f.slug}</div>
                {f.notification_email && (
                  <div className="text-[12px] text-skin-muted mt-1">
                    Notifierar: <span className="font-mono">{f.notification_email}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/anmalningar?form=${f.id}`}
                  className="px-3 py-1.5 bg-skin-cream border border-skin-border rounded-full text-[12px] font-semibold text-skin-ink no-underline"
                >
                  {f.submission_count} anmälningar →
                </Link>
                <button
                  onClick={() => setEditingId(f.id)}
                  className="px-3 py-1.5 bg-skin-ink text-skin-cream rounded-full text-[12px] font-semibold"
                >
                  Redigera
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
