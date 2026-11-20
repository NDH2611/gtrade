"use client";

import { useCallback, useSyncExternalStore } from "react";

export type SiteLocale = "en" | "vi";
const EVENT = "mila:locale-change";
const STORAGE = "mila:locale";

function normalize(value: string | null): SiteLocale {
  return value === "vi" ? "vi" : "en";
}

function snapshot(): SiteLocale {
  if (typeof window === "undefined") return "en";
  const query = new URLSearchParams(window.location.search).get("locale");
  if (query === "en" || query === "vi") return query;
  try {
    return normalize(window.localStorage.getItem(STORAGE));
  } catch {
    return "en";
  }
}

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener(EVENT, onStoreChange);
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(EVENT, onStoreChange);
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function serverSnapshot(): SiteLocale {
  return "en";
}

export function useSiteLocale(): readonly [SiteLocale, (value: SiteLocale) => void] {
  const locale = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const setLocale = useCallback((next: SiteLocale) => {
    try {
      window.localStorage.setItem(STORAGE, next);
    } catch {
      // The locale can still be changed without localStorage.
    }
    const url = new URL(window.location.href);
    url.searchParams.set("locale", next);
    window.history.replaceState(window.history.state, "", url.toString());
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [locale, setLocale] as const;
}
