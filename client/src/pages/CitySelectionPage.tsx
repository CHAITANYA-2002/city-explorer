import { useNavigate } from "react-router-dom";
import { CitySelection } from "@/components/CitySelection";
import { useQuery } from "@tanstack/react-query";
import type { City } from "@shared/schema";
import { useTrip } from "@/contexts/TripContext";

export default function CitySelectionPage() {
  const navigate = useNavigate();
  const { setCity } = useTrip();

  const { data: cities = [], isLoading, isError, refetch } = useQuery<City[]>({
    queryKey: ["/api/cities"],
  });

  return (
    <CitySelection
      cities={cities}
      isLoading={isLoading}
      isError={isError}
      onRetry={() => refetch()}
      onSelectCity={(city) => {
        setCity(city);
        navigate("/trip");
      }}
      onBack={() => navigate("/")}
    />
  );
}
