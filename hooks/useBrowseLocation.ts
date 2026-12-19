import { useEffect } from "react";
import { locateGuest } from "@/api/guestThunks";
import { useAppDispatch, useAppSelector } from "@/redux/store";

/**
 * Where to show pitches and games around. Sign-up doesn't ask for location, so
 * this uses the account's saved location when it has one (older accounts), and
 * otherwise asks the phone the first time a screen needs it. Refusing is fine:
 * it browses around Lagos. Guests work the same way.
 *
 * Pass `ask: false` on screens that only refresh a list, so they reuse the
 * answer without prompting for location themselves.
 */
export function useBrowseLocation({ ask = true }: { ask?: boolean } = {}) {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((s) => s.auth);
  const area = useAppSelector((s) => s.guest);

  const coords = isAuthenticated ? user?.location?.coordinates : undefined;
  const saved = coords?.length === 2 && (coords[0] !== 0 || coords[1] !== 0);

  useEffect(() => {
    if (ask && !saved && area.source == null && !area.locating)
      dispatch(locateGuest());
  }, [dispatch, ask, saved, area.source, area.locating]);

  if (saved) {
    const [lat, lng] = coords!;
    return { lat, lng, ready: true, locating: false, isDefault: false };
  }
  return {
    lat: area.lat,
    lng: area.lng,
    /** False until the phone has answered (or refused). */
    ready: area.source != null,
    locating: area.locating,
    /** True when showing Lagos because no location was shared. */
    isDefault: area.source === "default",
  };
}
