"use client";

import { createContext, useContext } from "react";

// The clinic's main phone number (Contact Us → the "Hotline" line, else the first number), for
// Client Components that show it on every page — the header's top bar. Read once in the root
// layout, so each page doesn't have to pass it down.
const HotlineContext = createContext("");

export function HotlineProvider({ number, children }) {
  return <HotlineContext.Provider value={number || ""}>{children}</HotlineContext.Provider>;
}

export function useHotline() {
  return useContext(HotlineContext);
}
