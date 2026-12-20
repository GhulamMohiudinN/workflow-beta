"use client";

/**
 * Gate for the owner console (/platform and /platform/budget).
 *
 * Nothing here renders until the visitor is known to be the platform owner:
 * someone not signed in goes to the login page, and a signed-in company admin,
 * team member or donor goes to their own home. The server refuses the data
 * either way; this keeps the console itself from being shown to anyone else.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { homeRouteFor } from "../utils/homeRoute";

const readJson = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function PlatformLayout({ children }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const user = readJson("user");
    const token = localStorage.getItem("token") || localStorage.getItem("accessToken");
    if (!user || !token) {
      router.replace("/login");
      return;
    }
    if (user.userType !== "owner") {
      router.replace(homeRouteFor(user, readJson("workspace")));
      return;
    }
    const id = window.setTimeout(() => setAllowed(true), 0);
    return () => window.clearTimeout(id);
  }, [router]);

  if (!allowed) return null;
  return children;
}
