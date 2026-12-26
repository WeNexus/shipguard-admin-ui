import { useState } from "react";
import { apiFetch } from "../../../lib/api-client";

/**
 * POST one action to `admin/api/subscriber`, with its own busy and error state.
 *
 * ⚠️ CONTRACT: switches send their **CURRENT** value and the backend writes the NEGATION
 * (`admin-subscriber-mutations.service.ts`), so do NOT pre-negate — `!value` would make the switch
 * a no-op. The two exceptions are `productHideSwitch` and `customSelector`: they are optional on
 * the backend and written as-is, so those callers send the NEW value.
 */
export function useStoreAction(storeId: string, onSaved: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (fields: Record<string, string>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    const formData = new FormData();
    formData.append("storeId", storeId);
    for (const [key, value] of Object.entries(fields)) {
      formData.append(key, value);
    }

    try {
      const res = await apiFetch("admin/api/subscriber", {
        method: "POST",
        body: formData,
      });
      if (!res?.success) throw new Error(res?.error ?? "Not saved");
      onSaved();
      return true;
    } catch (err) {
      console.error("Error updating store setting:", err);
      setError("Could not save. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, setError, send };
}
