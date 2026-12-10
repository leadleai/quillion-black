import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isOperator, riddleAccess } from "@/lib/riddle/access";
import { resolve } from "@/lib/riddle/content";
import { CodexGate } from "../CodexGate";
import { DoorBox } from "../DoorBox";
import { Folio } from "../Folio";

/**
 * Every door of the Order. Addresses, copy and checks come from the
 * encrypted content; this file holds none of them. Unknown addresses, and
 * doors whose time has not come, fall through to ../not-found.tsx (404).
 */
async function find(slug: string[]) {
  if (slug.length !== 1 || !(await riddleAccess())) return null;
  return resolve(slug[0], await isOperator());
}

export async function generateMetadata({ params }: PageProps<"/riddle/[...slug]">): Promise<Metadata> {
  const r = await find((await params).slug);
  return { title: r?.kind === "page" ? r.page.title : "Nothing stands here" };
}

export default async function Door({ params }: PageProps<"/riddle/[...slug]">) {
  const r = await find((await params).slug);
  if (!r) notFound();
  if (r.kind === "alias") redirect(`/riddle/${r.to}`);

  const { page } = r;
  return (
    <Folio
      title={page.title}
      folio={page.folio}
      foot={page.footSeal && <><br />Each door is named for the word that opened it, as the Order names all things: by its seal.</>}
    >
      <div dangerouslySetInnerHTML={{ __html: page.html[0] }} />
      {page.gate && <CodexGate {...page.gate} />}
      {page.html.slice(1).map((h, i) => (
        <div key={i} dangerouslySetInnerHTML={{ __html: h }} />
      ))}
      {page.keys && page.prompt && <DoorBox prompt={page.prompt} keys={page.keys} />}
    </Folio>
  );
}
