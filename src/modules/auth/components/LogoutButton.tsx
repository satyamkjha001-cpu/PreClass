"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/api-client";

export default function LogoutButton() {
  const [isPending, setIsPending] = useState(false);

  async function logout() {
    setIsPending(true);

    try {
      await apiRequest("/api/auth/logout", "POST");
      // A full page load also clears this user's pages from browser memory.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    } catch {
      setIsPending(false);
      window.alert("Could not log out. Please try again.");
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={isPending}
      className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
    >
      Log out
    </button>
  );
}
