import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  Page,
  SBadge,
  SBanner,
  SButton,
  SEmptyState,
  SkeletonText,
  SParagraph,
  SSection,
  SStack,
  SText,
  Tabs,
  TextField,
} from "../../components/ui";
import { ApiError, apiFetch } from "../../lib/api-client";
import { problemShort, STATE_META } from "./support/support-copy";
import type { StoreVerdictListItem } from "./type";

const TABS = [
  {
    id: "not_working",
    content: "Not working",
    filter: (s: StoreVerdictListItem) => s.verdict.state === "not_working",
    empty: "No store has emails that aren't being sent.",
  },
  {
    id: "attention",
    content: "Needs attention",
    filter: (s: StoreVerdictListItem) => s.verdict.state === "attention",
    empty: "No store needs attention.",
  },
  {
    id: "custom",
    content: "All custom senders",
    filter: (s: StoreVerdictListItem) => s.kind !== "DEFAULT",
    empty: "Every store uses ShipGuard's default sender.",
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

/**
 * "Find stores with email problems". The tab lives in `?tab=` so the overview's numbers can link
 * straight to their list.
 */
export default function ProblemStores() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tabIndex = Math.max(
    0,
    TABS.findIndex((t) => t.id === (params.get("tab") as TabId)),
  );
  const tab = TABS[tabIndex];

  const [stores, setStores] = useState<StoreVerdictListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    apiFetch<StoreVerdictListItem[]>("admin/notification-settings/stores")
      .then(setStores)
      .catch((err) =>
        setError(
          err instanceof ApiError
            ? err.message
            : "The store list could not be loaded.",
        ),
      );
  }, []);

  const counts = useMemo(
    () => TABS.map((t) => stores?.filter(t.filter).length ?? 0),
    [stores],
  );

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (stores ?? [])
      .filter(tab.filter)
      .filter(
        (s) =>
          !needle ||
          s.name.toLowerCase().includes(needle) ||
          s.domain.toLowerCase().includes(needle),
      );
  }, [stores, tab, search]);

  return (
    <Page
      fullWidth
      title="Stores with email problems"
      subtitle="Every installed store, checked from its saved settings"
      back={{ label: "Notification settings", href: "#/notification-settings" }}
    >
      {error && <SBanner tone="critical">{error}</SBanner>}

      <SSection>
        <SStack gap="small">
          <Tabs
            tabs={TABS.map((t, i) => ({
              content: stores ? `${t.content} (${counts[i]})` : t.content,
            }))}
            selected={tabIndex}
            onSelect={(i) => setParams({ tab: TABS[i].id })}
          />
          <TextField
            type="search"
            label="Search stores"
            labelHidden
            placeholder="Search by store name or domain"
            value={search}
            onValueChange={setSearch}
            autoComplete="off"
          />

          {!stores && !error && (
            <div aria-busy="true">
              <SkeletonText lines={6} />
            </div>
          )}

          {stores && rows.length === 0 && (
            <SEmptyState
              heading={search ? "No matching stores" : "Nothing here"}
            >
              <SParagraph slot="subheading">
                {search ? "Try a different name or domain." : tab.empty}
              </SParagraph>
            </SEmptyState>
          )}

          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-pui text-[13px] leading-5 tracking-[-0.13px] text-pui-text">
                <thead className="border-b border-pui-border text-pui-text-subdued">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Store</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">What's wrong</th>
                    <th className="py-2 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((store) => {
                    const meta = STATE_META[store.verdict.state];
                    return (
                      <tr
                        key={store.domain}
                        className="border-b border-pui-border-subdued align-top"
                      >
                        <td className="py-3 pr-4">
                          <div className="font-medium">{store.name}</div>
                          <div className="text-xs text-pui-text-subdued">
                            {store.domain}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <SBadge tone={meta.tone}>{meta.label}</SBadge>
                        </td>
                        <td className="py-3 pr-4">
                          {store.verdict.problems.length ? (
                            <ul className="space-y-0.5">
                              {store.verdict.problems.map((p) => (
                                <li key={p.code}>{problemShort(p)}</li>
                              ))}
                            </ul>
                          ) : (
                            <SText color="subdued">Nothing found</SText>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <SButton
                            onClick={() =>
                              navigate(
                                `/notification-settings/store?domain=${encodeURIComponent(store.domain)}`,
                              )
                            }
                          >
                            Check store
                          </SButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <SParagraph fontSize="small" color="subdued">
            Gmail connections are only checked live on the store page — a Gmail
            store listed as working can still turn out to be disconnected there.
          </SParagraph>
        </SStack>
      </SSection>
    </Page>
  );
}
