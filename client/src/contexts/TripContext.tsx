import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import type { City, Location, CategoryType } from "@shared/schema";

export type ExploreMode = "map" | "itinerary" | "custom";

export interface PlannedStop {
  title: string;
  description?: string;
  type?: string;
  time?: string;
  area?: string;
  notes?: string;
  duration?: number;
}

export interface PlannedDay {
  day: number;
  title: string;
  stops: PlannedStop[];
  overview?: string;
}

interface TripState {
  city: City | null;
  days: number | null;
  interests: string[];
  exploreMode: ExploreMode;
  customItinerary: Location[];
  dayPlan: PlannedDay[];
  selectedCategory: CategoryType | null;
  userLocation: [number, number] | null;
}

interface TripContextType extends TripState {
  setCity: (city: City | null) => void;
  setDays: (days: number | null) => void;
  setInterests: (interests: string[]) => void;
  setExploreMode: (mode: ExploreMode) => void;
  setCustomItinerary: (itin: Location[]) => void;
  setDayPlan: (plan: PlannedDay[]) => void;
  setSelectedCategory: (cat: CategoryType | null) => void;
  setUserLocation: (loc: [number, number] | null) => void;

  // High-level actions
  addLocation: (loc: Location, day?: number) => void;
  removeLocation: (locationName: string) => void;
  reorderStops: (dayIndex: number, fromIndex: number, toIndex: number) => void;
  clearTrip: () => void;
}

const TripContext = createContext<TripContextType | undefined>(undefined);

const STORAGE_KEYS = {
  city: "selectedCity",
  days: "tripDays",
  exploreMode: "exploreMode",
  customItinerary: "customItinerary",
  dayPlan: "dayPlan",
  interests: "tripInterests",
} as const;

const EXPLORE_MODES: ExploreMode[] = ["map", "itinerary", "custom"];

/**
 * sessionStorage throws in Safari private mode and when storage is disabled,
 * and any hand-edited/stale value would crash JSON.parse on boot. Both are
 * treated as "no saved trip" rather than a white screen.
 */
function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStored(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable — the trip just won't survive a reload.
  }
}

function loadInitialState(): TripState {
  const days = readStored<number | null>(STORAGE_KEYS.days, null);
  const exploreMode = readStored<ExploreMode>(STORAGE_KEYS.exploreMode, "map");
  const customItinerary = readStored<Location[]>(STORAGE_KEYS.customItinerary, []);
  const dayPlan = readStored<PlannedDay[]>(STORAGE_KEYS.dayPlan, []);
  const interests = readStored<string[]>(STORAGE_KEYS.interests, []);

  return {
    city: readStored<City | null>(STORAGE_KEYS.city, null),
    days: typeof days === "number" && Number.isFinite(days) ? days : null,
    interests: Array.isArray(interests) ? interests : [],
    exploreMode: EXPLORE_MODES.includes(exploreMode) ? exploreMode : "map",
    customItinerary: Array.isArray(customItinerary) ? customItinerary : [],
    dayPlan: Array.isArray(dayPlan) ? dayPlan : [],
    selectedCategory: null,
    userLocation: null,
  };
}

export function TripProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TripState>(loadInitialState);

  // Persist to sessionStorage on state changes
  useEffect(() => {
    writeStored(STORAGE_KEYS.city, state.city);
    writeStored(STORAGE_KEYS.days, state.days);
    writeStored(STORAGE_KEYS.exploreMode, state.exploreMode);
    writeStored(STORAGE_KEYS.customItinerary, state.customItinerary);
    writeStored(STORAGE_KEYS.dayPlan, state.dayPlan);
    writeStored(STORAGE_KEYS.interests, state.interests);
  }, [
    state.city,
    state.days,
    state.exploreMode,
    state.customItinerary,
    state.dayPlan,
    state.interests,
  ]);

  const setCity = useCallback((city: City | null) => setState(s => ({ ...s, city })), []);
  const setDays = useCallback((days: number | null) => setState(s => ({ ...s, days })), []);
  const setInterests = useCallback((interests: string[]) => setState(s => ({ ...s, interests })), []);
  const setExploreMode = useCallback((exploreMode: ExploreMode) => setState(s => ({ ...s, exploreMode })), []);
  const setCustomItinerary = useCallback((customItinerary: Location[]) => setState(s => ({ ...s, customItinerary })), []);
  const setDayPlan = useCallback((dayPlan: PlannedDay[]) => setState(s => ({ ...s, dayPlan })), []);
  const setSelectedCategory = useCallback((selectedCategory: CategoryType | null) => setState(s => ({ ...s, selectedCategory })), []);
  const setUserLocation = useCallback((userLocation: [number, number] | null) => setState(s => ({ ...s, userLocation })), []);

  const addLocation = useCallback((loc: Location, day?: number) => {
    setState(s => {
      // Adding the same place twice would duplicate map markers and stops.
      if (s.customItinerary.some(l => l.name === loc.name)) return s;

      const customItinerary = [...s.customItinerary, loc];
      const dayIndex = day !== undefined ? day - 1 : -1;

      if (dayIndex < 0 || dayIndex >= s.dayPlan.length) {
        return { ...s, customItinerary };
      }

      // Copy the target day and its stops instead of pushing into state.
      const dayPlan = s.dayPlan.map((d, i) =>
        i === dayIndex
          ? {
              ...d,
              stops: [
                ...d.stops,
                {
                  title: loc.name,
                  description: loc.description,
                  type: loc.category,
                },
              ],
            }
          : d
      );

      return { ...s, customItinerary, dayPlan };
    });
  }, []);

  const removeLocation = useCallback((locationName: string) => {
    setState(s => ({
      ...s,
      customItinerary: s.customItinerary.filter(l => l.name !== locationName),
      dayPlan: s.dayPlan.map(d => ({
        ...d,
        stops: d.stops.filter(st => st.title !== locationName),
      })),
    }));
  }, []);

  const reorderStops = useCallback((dayIndex: number, fromIndex: number, toIndex: number) => {
    setState(s => {
      const day = s.dayPlan[dayIndex];
      if (!day) return s;

      const lastIndex = day.stops.length - 1;
      // Guard against out-of-range moves (e.g. "up" on the first stop), which
      // would otherwise silently drop or duplicate a stop.
      if (
        fromIndex < 0 || fromIndex > lastIndex ||
        toIndex < 0 || toIndex > lastIndex ||
        fromIndex === toIndex
      ) {
        return s;
      }

      const stops = [...day.stops];
      const [moved] = stops.splice(fromIndex, 1);
      stops.splice(toIndex, 0, moved);

      return {
        ...s,
        dayPlan: s.dayPlan.map((d, i) => (i === dayIndex ? { ...d, stops } : d)),
      };
    });
  }, []);

  const clearTrip = useCallback(() => {
    // Only drop this app's keys — sessionStorage.clear() would wipe anything
    // else sharing the origin.
    try {
      Object.values(STORAGE_KEYS).forEach(key => sessionStorage.removeItem(key));
    } catch {
      // Ignore unavailable storage.
    }
    setState({
      city: null,
      days: null,
      interests: [],
      exploreMode: "map",
      customItinerary: [],
      dayPlan: [],
      selectedCategory: null,
      userLocation: null,
    });
  }, []);

  const value = useMemo<TripContextType>(
    () => ({
      ...state,
      setCity,
      setDays,
      setInterests,
      setExploreMode,
      setCustomItinerary,
      setDayPlan,
      setSelectedCategory,
      setUserLocation,
      addLocation,
      removeLocation,
      reorderStops,
      clearTrip,
    }),
    [
      state,
      setCity,
      setDays,
      setInterests,
      setExploreMode,
      setCustomItinerary,
      setDayPlan,
      setSelectedCategory,
      setUserLocation,
      addLocation,
      removeLocation,
      reorderStops,
      clearTrip,
    ]
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const context = useContext(TripContext);
  if (context === undefined) {
    throw new Error("useTrip must be used within a TripProvider");
  }
  return context;
}
