import { BeredskapTool } from "@/components/beredskap/BeredskapTool";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Beredskaps- & Off-grid-analys · Energiskap Tjörn",
  description:
    "Bygg ihop ditt energisystem och se om det går ihop — över dygnet och året. " +
    "Interaktivt verktyg från Energiskap Tjörn.",
};

export default function BeredskapPage() {
  return <BeredskapTool />;
}
