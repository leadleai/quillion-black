import { headers } from "next/headers";
import { riddleAccess } from "@/lib/riddle/access";
import { isCloseMiss } from "@/lib/riddle/content";
import { Folio } from "./Folio";

/**
 * "Nothing stands here" (HTTP 404). If a participant typed an answer as an
 * address (/riddle/airy), they are told they are close (brief §7.4).
 */
export default async function NothingStandsHere() {
  const path = (await headers()).get("x-qb-path") ?? "";
  const last = path.split("/").filter(Boolean).pop() ?? "";
  const close = last && (await riddleAccess()) ? isCloseMiss(last) : false;

  return (
    <Folio title="Nothing stands here">
      <p className="text-center">
        {close ? (
          <>
            You are close. That word is right, but doors are not named by words. Each door is named by the <em>seal</em> of the word. A
            seal turns any word into the same string every time, and it cannot be undone. The Order seals in sixty-four characters. Take
            the first ten and use those as the address.
          </>
        ) : (
          "Nothing stands at this address. The Order does not name its doors by words. It names them by seals."
        )}
      </p>
    </Folio>
  );
}
