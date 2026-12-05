"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { FormBlock } from "@/lib/cms/blocks";
import { FormRenderer } from "./FormRenderer";

interface FormData {
  id: string;
  title: string;
  description: string;
  fields: unknown;
  success_message: string;
}

export function FormBlockRenderer({ block }: { block: FormBlock }) {
  const [form, setForm] = useState<FormData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!block.form_id) {
      setLoading(false);
      return;
    }
    (async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("forms")
        .select("id, title, description, fields, success_message")
        .eq("id", block.form_id)
        .maybeSingle();
      setForm(data as FormData | null);
      setLoading(false);
    })();
  }, [block.form_id]);

  if (!block.form_id) {
    return (
      <div className="my-8 p-5 bg-skin-cream border border-dashed border-skin-border rounded-[14px] text-skin-muted text-sm">
        Formulärblock utan formulär valt.
      </div>
    );
  }
  if (loading) {
    return <div className="my-8 p-5 text-skin-muted text-sm">Laddar formulär …</div>;
  }
  if (!form) {
    return (
      <div className="my-8 p-5 bg-skin-cream border border-dashed border-skin-border rounded-[14px] text-skin-muted text-sm">
        Formuläret hittades inte.
      </div>
    );
  }

  return (
    <div className="mt-8">
      <FormRenderer
        formId={form.id}
        title={block.override_title || form.title}
        description={form.description}
        fields={form.fields}
        successMessage={form.success_message}
      />
    </div>
  );
}
