import type { IconType } from "../ui";

export interface INavItem {
  name: string;
  url: string;
  icon: IconType;
  /** Small pill after the name, e.g. "Beta". */
  badge?: string;
}

export interface INavGroup {
  /** Omitted for the first group, which needs no heading. */
  label?: string;
  items: INavItem[];
}

export interface TopBarSlots {
  heading: HTMLDivElement | null;
  actions: HTMLDivElement | null;
}

export interface IActiveDates {
  title: string;
  alias: string;
  period: {
    since: Date | string;
    until: Date | string;
  };
}
