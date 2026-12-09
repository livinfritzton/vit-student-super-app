import { useEffect } from "react";
import type { CampusMapViewProps, MapCommand, MapEvent } from "../components/campusMapTypes";

/**
 * Keeps the Leaflet page (inside a WebView on phones, an iframe on web) in sync
 * with the React props. `post` delivers a command to the page.
 */
export function useMapSync(
  post: (command: MapCommand) => void,
  ready: boolean,
  props: CampusMapViewProps
) {
  const { places, selectedId, userLocation, mapStyle, focus } = props;

  useEffect(() => {
    if (!ready) return;
    post({
      type: "places",
      fit: true,
      places: places.map((place) => ({
        id: place.id,
        name: place.name,
        cat: place.category,
        lat: place.latitude,
        lng: place.longitude,
        approx: !!place.approximate,
      })),
    });
    // `post` is stable for the lifetime of the component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, places]);

  useEffect(() => {
    if (!ready) return;
    post({ type: "select", id: selectedId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, selectedId, places]);

  useEffect(() => {
    if (!ready) return;
    post({
      type: "user",
      user: userLocation
        ? { lat: userLocation.latitude, lng: userLocation.longitude, acc: userLocation.accuracy }
        : null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, userLocation]);

  useEffect(() => {
    if (!ready) return;
    post({ type: "style", style: mapStyle });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, mapStyle]);

  useEffect(() => {
    if (!ready || !focus) return;
    post({ type: "focus", target: focus.target, id: focus.placeId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, focus]);
}

/** Dispatches an event coming out of the page to the matching prop callback. */
export function handleMapEvent(
  event: MapEvent,
  props: Pick<CampusMapViewProps, "onSelect" | "onLongPress" | "onMapError">,
  setReady: (ready: boolean) => void
) {
  switch (event.type) {
    case "ready":
      setReady(true);
      break;
    case "select":
      props.onSelect(event.id);
      break;
    case "longpress":
      props.onLongPress?.(event.lat, event.lng);
      break;
    case "error":
      props.onMapError?.(event.message);
      break;
  }
}
