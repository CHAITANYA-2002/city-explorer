import { useNavigate, Navigate } from "react-router-dom";
import { TripPreference } from "@/components/TripPreference";
import { useTrip } from "@/contexts/TripContext";
import type { CategoryType } from "@shared/schema";

export default function TripPreferencePage() {
  const navigate = useNavigate();
  const { city, exploreMode, interests, setSelectedCategory } = useTrip();

  if (!city) {
    return <Navigate to="/cities" replace />;
  }

  return (
    <TripPreference
      cityName={city.name}
      onBack={() => navigate("/cities")}
      onContinue={() => {
        // Interests used to be collected and then ignored. The first pick now
        // seeds the map/itinerary filter, which the user can clear at any time.
        setSelectedCategory((interests[0] as CategoryType) ?? null);

        if (exploreMode === "custom") {
          navigate("/planner");
        } else {
          navigate("/map");
        }
      }}
    />
  );
}
