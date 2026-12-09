import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";

import type { UserLocation } from "../components/campusMapTypes";

export type GpsStatus =
  | "idle" // not started
  | "requesting" // asking permission / waiting for the first fix
  | "active" // we have a position and keep updating it
  | "denied" // permission refused
  | "unavailable" // location services are switched off
  | "error"; // anything else

function toUserLocation(position: Location.LocationObject): UserLocation {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy ?? null,
  };
}

/**
 * Live GPS position for the campus map.
 *  - `start()` asks for permission (if needed), gets a first fix and then keeps
 *    the position updated while the screen is open. Resolves true on success.
 *  - Tracking starts only when the user requests it.
 */
export function useUserLocation() {
  const [status, setStatus] = useState<GpsStatus>("idle");
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [message, setMessage] = useState("");
  const subscription = useRef<Location.LocationSubscription | null>(null);
  const mounted = useRef(true);

  const stopWatching = useCallback(() => {
    subscription.current?.remove();
    subscription.current = null;
  }, []);

  const start = useCallback(async (): Promise<boolean> => {
    setStatus("requesting");
    setMessage("");
    try {
      let servicesOn = true;
      try {
        servicesOn = await Location.hasServicesEnabledAsync();
      } catch {
        servicesOn = true; // some platforms cannot tell; try anyway
      }
      if (!servicesOn) {
        if (mounted.current) {
          setStatus("unavailable");
          setMessage("Location services are turned off. Switch on GPS / Location in your device settings.");
        }
        return false;
      }

      let permission = await Location.getForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        permission = await Location.requestForegroundPermissionsAsync();
      }
      if (permission.status !== "granted") {
        if (mounted.current) {
          setStatus("denied");
          setMessage("Location permission is off, so your position can't be shown on the map.");
        }
        return false;
      }

      const first = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      if (!mounted.current) return false;
      setLocation(toUserLocation(first));
      setStatus("active");

      stopWatching();
      const watcher = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 3000, distanceInterval: 3 },
        (position) => {
          if (mounted.current) setLocation(toUserLocation(position));
        }
      );
      if (mounted.current) subscription.current = watcher;
      else watcher.remove();
      return true;
    } catch (error) {
      if (mounted.current) {
        const text = error instanceof Error ? error.message : String(error);
        if (/denied|unauthori[sz]ed|permission/i.test(text)) {
          setStatus("denied");
          setMessage("Location permission is off, so your position can't be shown on the map.");
        } else {
          setStatus("error");
          setMessage("Couldn't get your location. Go outdoors and try again.");
        }
      }
      return false;
    }
  }, [stopWatching]);

  useEffect(() => {
    mounted.current = true;
    // GPS starts only after an explicit user request.
    return () => {
      mounted.current = false;
      stopWatching();
    };
  }, [stopWatching]);

  return { status, location, message, start };
}
