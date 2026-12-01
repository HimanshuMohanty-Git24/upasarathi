// The home page's Veda → Upanishad map: four Vedas, each bracketing the Upanishads that close it. Plain server-rendered
// HTML (no graph library, no script), so it is drawn the moment the page arrives, reads at every width, and every
// node is a real link: a Veda opens in the Map, an Upanishad opens its passages.
import Link from "next/link";
import { UpanishadEmblem } from "@/components/art/UpanishadEmblem";

export interface VedaGroup {
  id: string;
  label: string;
  texts: { id: string; iast: string; section?: string }[];
}

export function VedaMap({ groups }: { groups: VedaGroup[] }) {
  return (
    <ol className="vmap" aria-label="The four Vedas and the thirteen Principal Upanishads that close them">
      {groups.map((g) => (
        <li key={g.id} className="vmap-veda">
          <Link href={`/map?node=${encodeURIComponent(`veda:${g.id}`)}&roots=1`} className="vmap-root" title={`${g.label} in the map`}>
            <span className="vmap-k"><span className="dot !h-[7px] !w-[7px]" style={{ background: "var(--gold)" }} />Veda · {g.texts.length} Upanishad{g.texts.length === 1 ? "" : "s"}</span>
            <span className="vmap-name">{g.label}</span>
          </Link>
          <ul className="vmap-texts">
            {g.texts.map((t) => (
              <li key={t.id} className="min-w-0">
                <Link href={`/u/${t.id}`} className="vmap-text" title={`Read the ${t.iast} Upaniṣad`}>
                  <UpanishadEmblem id={t.id} size={32} className="shrink-0 text-text-2" />
                  <span className="min-w-0">
                    <small>{t.section ? `${t.section} section` : "Upanishad"}</small>
                    <b>{t.iast}</b>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
