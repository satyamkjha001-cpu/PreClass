"use client";

import { useSyncExternalStore } from "react";

// The year never changes while the page is open, so nothing to subscribe to.
const subscribe = () => () => {};

export default function CurrentYear() {
  // Empty on the server, filled in the browser: avoids a stale prerendered
  // year and a hydration mismatch.
  const year = useSyncExternalStore(
    subscribe,
    () => String(new Date().getFullYear()),
    () => "",
  );

  return <>{year}</>;
}
