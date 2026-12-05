"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BlockListEditor } from "@/components/cms/BlockListEditor";
import type { Block } from "@/lib/cms/blocks";

interface Props {
  initialBlocks: Block[];
}

/**
 * Footer har ingen "row" i vanlig mening — den hänger på site_settings.id='main'.
 * Så vi använder inte BlockListEditor direkt mot en tabell­kolumn utan skriver
 * sökt vägen manuellt.
 */
export function EditableFooter({ initialBlocks }: Props) {
  // Vi använder en liten "mellanhand" — BlockListEditor skriver mot tabellen,
  // men site_settings har en fast id. Vi plockar id vid mount så vi vet vilken
  // rad den riktar sig mot.
  const [rowId, setRowId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("site_settings").select("id").eq("id", "main").maybeSingle();
      setRowId(data?.id ?? null);
    })();
  }, []);

  if (!rowId) {
    // Rendera som läs-läge tills vi har id:t
    return (
      <div className="opacity-70">
        {initialBlocks.map((b) => (
          <div key={b.id} />
        ))}
      </div>
    );
  }

  return (
    <div className="footer-admin">
      <div className="mb-3 text-[11px] font-semibold text-skin-muted uppercase tracking-[0.06em]">
        Sidfot — redigeras inline
      </div>
      <BlockListEditor
        rowId={rowId}
        table="site_settings"
        column="footer_blocks"
        initial={initialBlocks}
        canEdit
        uploadPrefix="sidfot"
      />
    </div>
  );
}
