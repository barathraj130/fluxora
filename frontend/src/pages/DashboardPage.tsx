import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { MapView } from "../components/map/MapView";
import { LightDetailPanel } from "../components/lights/LightDetailPanel";
import { useLights } from "../hooks/useLights";

export function DashboardPage() {
  const { lights, loading } = useLights();
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedId = searchParams.get("lightId") ? Number(searchParams.get("lightId")) : null;

  const handleSelect = useCallback(
    (id: number) => {
      setSearchParams({ lightId: String(id) });
    },
    [setSearchParams]
  );

  const handleClose = useCallback(() => {
    setSearchParams({});
  }, [setSearchParams]);

  return (
    <>
      <MapView lights={lights} selectedId={selectedId} onSelect={handleSelect} loading={loading} />
      <LightDetailPanel lightId={selectedId} onClose={handleClose} />
    </>
  );
}
