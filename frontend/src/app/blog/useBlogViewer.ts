"use client";

import { useAuth } from "@/context/AuthContext";

export function useBlogViewer() {
  const { user, isLoading } = useAuth();
  const identity = user as
    | { _id?: string; id?: string; sub?: string; role?: string }
    | null
    | undefined;
  return {
    loading: isLoading,
    id: identity?._id ?? identity?.id ?? identity?.sub,
    isTraveler: identity?.role === "traveler",
    isAdmin: identity?.role === "admin",
  };
}
