import { useRef, useState } from "react";
import { apiFetch } from "../../lib/api-client";
import type { AccessCheck } from "./type";

/** The server refuses more: it asks Shopify once per store. */
const MAX_CHECKED = 50;
const TIMEOUT_MS = 20_000;
const LIMIT_DAYS = 60;

export type Access = AccessCheck | "checking" | "too-many";

export const isLimited = (access: Access) =>
  typeof access === "object" && access.limited.length > 0;

/** Asks Shopify, before an import starts, which stores allow only the last 60 days. */
export function useAccessCheck() {
  const [access, setAccess] = useState<Access>("checking");
  const latest = useRef(0);

  const check = async (storeIds: string[], since: Date | undefined) => {
    const run = ++latest.current;
    const cutoff = Date.now() - LIMIT_DAYS * 24 * 60 * 60 * 1000;
    // The limit changes nothing for an import that starts later than it.
    if (since && since.getTime() > cutoff) {
      setAccess({ limited: [], unknown: [] });
      return;
    }
    if (storeIds.length > MAX_CHECKED) {
      setAccess("too-many");
      return;
    }
    setAccess("checking");
    let answer: AccessCheck;
    try {
      answer = await apiFetch<AccessCheck>(
        "admin/all-orders/backfill/check-access",
        {
          method: "POST",
          body: { storeIds },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );
    } catch {
      answer = { limited: [], unknown: storeIds };
    }
    // The admin may have closed the dialog and opened it for other stores meanwhile.
    if (run === latest.current) setAccess(answer);
  };

  return { access, check };
}
