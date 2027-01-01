import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  Clock,
  Crosshair,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Search,
  Star,
} from 'lucide-react';
import {
  trackDirectionsClick,
  trackGymDiscovery,
  trackPlaceSelected,
} from '../../lib/analytics';

interface LatLng {
  lat: number;
  lng: number;
}

interface PlaceResult {
  id: string;
  name: string;
  address: string;
  position: LatLng;
  rating?: number;
  userRatingCount?: number;
  openNow?: boolean;
  weekdayDescriptions?: string[];
  googleMapsUri?: string;
  primaryType?: string;
  phone?: string;
  website?: string;
}

interface RawPlace {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: {
    openNow?: boolean;
    weekdayDescriptions?: string[];
  };
  googleMapsUri?: string;
  primaryTypeDisplayName?: { text?: string };
  nationalPhoneNumber?: string;
  websiteUri?: string;
}

interface RouteSummary {
  destinationId: string;
  distanceMeters: number;
  durationText: string;
  encodedPolyline: string;
}

const DEFAULT_CENTER: LatLng = { lat: 12.9716, lng: 77.5946 }; // Bengaluru

const QUICK_CITIES: { label: string; center: LatLng }[] = [
  { label: 'Bengaluru', center: { lat: 12.9716, lng: 77.5946 } },
  { label: 'Mumbai', center: { lat: 19.076, lng: 72.8777 } },
  { label: 'Hyderabad', center: { lat: 17.385, lng: 78.4867 } },
  { label: 'Delhi NCR', center: { lat: 28.6139, lng: 77.209 } },
];

function safeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function formatDuration(durationStr?: string): string {
  if (!durationStr) return '—';
  const sec = Number(durationStr.replace('s', ''));
  if (!Number.isFinite(sec) || sec <= 0) return durationStr;
  const mins = Math.round(sec / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

function mapRawPlace(p: RawPlace): PlaceResult | null {
  const lat = p.location?.latitude;
  const lng = p.location?.longitude;
  if (!p.id || typeof lat !== 'number' || typeof lng !== 'number') return null;
  return {
    id: p.id,
    name: p.displayName?.text || 'Fitness Center',
    address: p.formattedAddress || 'Address unavailable',
    position: { lat, lng },
    rating: typeof p.rating === 'number' ? p.rating : undefined,
    userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : undefined,
    openNow: typeof p.regularOpeningHours?.openNow === 'boolean' ? p.regularOpeningHours.openNow : undefined,
    weekdayDescriptions: p.regularOpeningHours?.weekdayDescriptions,
    googleMapsUri: safeExternalUrl(p.googleMapsUri) || undefined,
    primaryType: p.primaryTypeDisplayName?.text,
    phone: p.nationalPhoneNumber,
    website: safeExternalUrl(p.websiteUri) || undefined,
  };
}

function MapViewportController({
  places,
  selectedPlace,
  routePolyline,
  origin,
}: {
  places: PlaceResult[];
  selectedPlace: PlaceResult | null;
  routePolyline: string;
  origin: LatLng | null;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const geometryLib = useMapsLibrary('geometry');
  const coreLib = useMapsLibrary('core');

  // Fit bounds when places list updates
  useEffect(() => {
    if (!map || !coreLib || places.length === 0) return;
    if (selectedPlace) {
      map.panTo(selectedPlace.position);
      return;
    }
    const bounds = new coreLib.LatLngBounds();
    places.forEach((p) => bounds.extend(p.position));
    if (origin) bounds.extend(origin);
    map.fitBounds(bounds, { top: 48, right: 48, bottom: 48, left: 48 });
  }, [map, coreLib, places, selectedPlace, origin]);

  // Draw decoded Routes API polyline on the map
  useEffect(() => {
    if (!map || !mapsLib || !geometryLib || !routePolyline) return;
    const decoded = geometryLib.encoding.decodePath(routePolyline);
    const polyline = new mapsLib.Polyline({
      path: decoded,
      map,
      strokeColor: '#B8FF2C',
      strokeOpacity: 0.92,
      strokeWeight: 5,
    });
    if (coreLib && decoded.length > 0) {
      const bounds = new coreLib.LatLngBounds();
      decoded.forEach((pt: unknown) => {
        if (pt && typeof pt === 'object' && 'lat' in pt && 'lng' in pt) {
          bounds.extend(pt as Parameters<typeof bounds.extend>[0]);
        }
      });
      map.fitBounds(bounds, { top: 56, right: 56, bottom: 56, left: 56 });
    }
    return () => {
      polyline.setMap(null);
    };
  }, [map, mapsLib, geometryLib, coreLib, routePolyline]);

  return null;
}

export function GymLocatorMap({
  mapsServerConfigured,
}: {
  mapsServerConfigured?: boolean;
}) {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';
  const mapId = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID as string | undefined) || 'DEMO_MAP_ID';

  const [query, setQuery] = useState('');
  const [center, setCenter] = useState<LatLng>(DEFAULT_CENTER);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [places, setPlaces] = useState<PlaceResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [route, setRoute] = useState<RouteSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [showHours, setShowHours] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const lastFailedKeyRef = useRef<string | null>(null);
  const detailLoadedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const win = window as unknown as { gm_authFailure?: () => void };
    const handler = () => {
      setAuthError(
        'Google Maps authentication failed. Confirm the Client Key HTTP referrer restrictions and enabled Maps JavaScript API.',
      );
    };
    win.gm_authFailure = handler;
    return () => {
      if (win.gm_authFailure === handler) {
        delete win.gm_authFailure;
      }
    };
  }, []);

  const selectedPlace = useMemo(
    () => places.find((p) => p.id === selectedId) || null,
    [places, selectedId],
  );

  const runSearch = useCallback(
    async (searchText: string, biasCenter?: LatLng) => {
      const clean = searchText.trim();
      if (!clean) return;
      const reqKey = `search:${clean.toLowerCase()}:${biasCenter ? `${biasCenter.lat.toFixed(2)},${biasCenter.lng.toFixed(2)}` : 'in'}`;
      if (lastFailedKeyRef.current === reqKey) return;

      setLoading(true);
      setErrorMsg(null);
      setRoute(null);
      trackGymDiscovery('search', clean);

      try {
        const res = await fetch('/api/places/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: clean, center: biasCenter, radiusMeters: 12000 }),
        });
        const data = (await res.json().catch(() => ({}))) as { places?: RawPlace[]; error?: string };
        if (!res.ok) {
          if (res.status === 400 || res.status === 403 || res.status === 429) {
            lastFailedKeyRef.current = reqKey;
          }
          setErrorMsg(data.error || `Gym search failed (HTTP ${res.status}).`);
          return;
        }
        lastFailedKeyRef.current = null;
        const parsed = (data.places || []).map(mapRawPlace).filter((p): p is PlaceResult => Boolean(p));
        setPlaces(parsed);
        if (parsed[0]) {
          setCenter(parsed[0].position);
          setSelectedId(parsed[0].id);
        } else {
          setSelectedId(null);
          setErrorMsg('No gyms found for that area. Try another city or neighborhood.');
        }
      } catch {
        setErrorMsg('Could not reach the gym search service. Please check your connection.');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const runNearby = useCallback(async (coords: LatLng, label?: string) => {
    const reqKey = `nearby:${coords.lat.toFixed(3)},${coords.lng.toFixed(3)}`;
    if (lastFailedKeyRef.current === reqKey) return;

    setLoading(true);
    setErrorMsg(null);
    setRoute(null);
    setCenter(coords);
    trackGymDiscovery('nearby', label);

    try {
      const res = await fetch('/api/places/nearby', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ center: coords, radiusMeters: 8000 }),
      });
      const data = (await res.json().catch(() => ({}))) as { places?: RawPlace[]; error?: string };
      if (!res.ok) {
        if (res.status === 400 || res.status === 403 || res.status === 429) {
          lastFailedKeyRef.current = reqKey;
        }
        setErrorMsg(data.error || `Nearby gym search failed (HTTP ${res.status}).`);
        return;
      }
      lastFailedKeyRef.current = null;
      const parsed = (data.places || []).map(mapRawPlace).filter((p): p is PlaceResult => Boolean(p));
      setPlaces(parsed);
      setSelectedId(parsed[0]?.id || null);
      if (parsed.length === 0) {
        setErrorMsg('No gyms found within 8 km. Try searching a wider city name.');
      }
    } catch {
      setErrorMsg('Unable to fetch nearby gyms right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported in this browser. Search by city name instead.');
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        void runNearby(coords, 'browser_geolocation');
      },
      () => {
        setLoading(false);
        setErrorMsg('Location access was denied. Search by city or choose a city shortcut below.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  const handleSelectPlace = async (place: PlaceResult) => {
    setSelectedId(place.id);
    setShowHours(false);
    if (route && route.destinationId !== place.id) setRoute(null);
    trackPlaceSelected(place.id, place.name);

    // Lazy-fetch place details (phone, website) only once per placeId
    if (detailLoadedRef.current.has(place.id)) return;
    detailLoadedRef.current.add(place.id);
    try {
      const res = await fetch(`/api/places/${encodeURIComponent(place.id)}`);
      if (!res.ok) {
        detailLoadedRef.current.delete(place.id);
        return;
      }
      const detail = (await res.json().catch(() => null)) as RawPlace | null;
      if (!detail) {
        detailLoadedRef.current.delete(place.id);
        return;
      }
      const mapped = mapRawPlace(detail);
      if (!mapped) return;
      setPlaces((prev) =>
        prev.map((item) => (item.id === place.id ? { ...item, ...mapped } : item)),
      );
    } catch {
      detailLoadedRef.current.delete(place.id);
    }
  };

  const handleDirections = async (place: PlaceResult) => {
    const originPoint = userLocation || center;
    setRouteLoading(true);
    setErrorMsg(null);
    trackDirectionsClick(place.id, 'DRIVE');

    try {
      const res = await fetch('/api/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: originPoint,
          destination: { placeId: place.id },
          travelMode: 'DRIVE',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        routes?: { distanceMeters?: number; duration?: string; polyline?: { encodedPolyline?: string } }[];
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not compute directions right now.');
        return;
      }
      const first = data.routes?.[0];
      if (!first?.polyline?.encodedPolyline) {
        setErrorMsg('No driving route returned for this location.');
        return;
      }
      setRoute({
        destinationId: place.id,
        distanceMeters: first.distanceMeters || 0,
        durationText: formatDuration(first.duration),
        encodedPolyline: first.polyline.encodedPolyline,
      });
    } catch {
      setErrorMsg('Failed to load directions from Google Routes API.');
    } finally {
      setRouteLoading(false);
    }
  };

  const displayError = authError || errorMsg;

  return (
    <div className="space-y-6">
      {/* Search Controls */}
      <div className="rounded-2xl border border-white/10 bg-[#0F1116]/90 backdrop-blur-xl p-4 sm:p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(query, userLocation || undefined);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#A1A8B3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search gyms by city, area, or club name (e.g. Indiranagar, Bandra)"
              aria-label="Search gyms by location"
              className="w-full h-11 rounded-xl border border-white/12 bg-[#07080B] pl-10 pr-4 text-sm text-white placeholder:text-[#68707F] focus:outline-none focus:border-[#B8FF2C] focus:ring-2 focus:ring-[#B8FF2C]/25 transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="h-11 px-6 rounded-xl bg-[#B8FF2C] hover:bg-[#CCFF5C] disabled:opacity-50 text-[#060608] text-xs font-extrabold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Find Gyms
          </button>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={loading}
            className="h-11 px-4 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[#B8FF2C]/55 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            <Crosshair className="w-4 h-4 text-[#B8FF2C]" />
            Near Me
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#A1A8B3] mr-1">Quick explore:</span>
          {QUICK_CITIES.map((city) => (
            <button
              key={city.label}
              type="button"
              onClick={() => {
                setQuery(city.label);
                void runNearby(city.center, city.label);
              }}
              className="rounded-full border border-white/12 bg-white/[0.03] hover:border-[#B8FF2C]/60 hover:text-[#B8FF2C] px-3 py-1 text-[11px] font-medium text-[#D4D8DF] transition-colors cursor-pointer"
            >
              {city.label}
            </button>
          ))}
          {mapsServerConfigured === false && (
            <span className="ml-auto text-[11px] text-amber-300/90">
              Live Places lookup activates once server Maps key is enabled.
            </span>
          )}
        </div>
      </div>

      {/* Visible Error Alert Banner */}
      {displayError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{displayError}</span>
        </div>
      )}

      {/* Map + Results Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive Google Map */}
        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-white/12 bg-[#0E1014] relative h-[420px] lg:h-[520px]">
          {!apiKey || authError ? (
            <div
              role="alert"
              className="w-full h-full flex flex-col items-center justify-center p-8 text-center gap-3 bg-[#0E1014]"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#B8FF2C]/12 border border-[#B8FF2C]/30 flex items-center justify-center text-[#B8FF2C]">
                <MapPin className="w-6 h-6" />
              </div>
              <h4 className="font-display text-lg font-bold text-white">
                Interactive map awaiting Maps key
              </h4>
              <p className="text-xs text-[#A1A8B3] max-w-sm leading-relaxed">
                {authError ||
                  'Configure VITE_GOOGLE_MAPS_API_KEY (restricted to authorized HTTP referrers) to display the interactive Google Map.'}
              </p>
            </div>
          ) : (
            <APIProvider apiKey={apiKey} language="en" region="IN">
              <GoogleMap
                defaultCenter={center}
                defaultZoom={12}
                mapId={mapId}
                internalUsageAttributionIds={['gmp_git_agentskills_v1']}
                gestureHandling="greedy"
                colorScheme="DARK"
                style={{ width: '100%', height: '100%' }}
              >
                <MapViewportController
                  places={places}
                  selectedPlace={selectedPlace}
                  routePolyline={route?.encodedPolyline || ''}
                  origin={userLocation}
                />

                {userLocation && (
                  <AdvancedMarker position={userLocation} title="Your location">
                    <Pin background="#FFFFFF" borderColor="#060608" glyphColor="#060608" scale={0.85} />
                  </AdvancedMarker>
                )}

                {places.map((place) => {
                  const isSelected = place.id === selectedId;
                  return (
                    <AdvancedMarker
                      key={place.id}
                      position={place.position}
                      title={place.name}
                      onClick={() => void handleSelectPlace(place)}
                    >
                      <Pin
                        background={isSelected ? '#B8FF2C' : '#15181F'}
                        borderColor={isSelected ? '#060608' : '#B8FF2C'}
                        glyphColor={isSelected ? '#060608' : '#B8FF2C'}
                        scale={isSelected ? 1.15 : 0.95}
                      />
                    </AdvancedMarker>
                  );
                })}

                {selectedPlace && (
                  <InfoWindow
                    position={selectedPlace.position}
                    onCloseClick={() => setSelectedId(null)}
                  >
                    <div className="min-w-[200px] max-w-[260px] text-[#0B0D10] p-1 space-y-1">
                      <p className="font-bold text-sm leading-snug">{selectedPlace.name}</p>
                      <p className="text-xs text-zinc-600 leading-snug">{selectedPlace.address}</p>
                      {selectedPlace.rating !== undefined && (
                        <p className="text-xs font-semibold text-zinc-800">
                          ★ {selectedPlace.rating}
                          {selectedPlace.userRatingCount ? ` (${selectedPlace.userRatingCount})` : ''}
                          {typeof selectedPlace.openNow === 'boolean' && (
                            <span
                              className={`ml-2 font-medium ${
                                selectedPlace.openNow ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              {selectedPlace.openNow ? 'Open now' : 'Closed'}
                            </span>
                          )}
                        </p>
                      )}
                      {selectedPlace.googleMapsUri && (
                        <a
                          href={selectedPlace.googleMapsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline pt-0.5"
                        >
                          Open in Google Maps
                        </a>
                      )}
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </APIProvider>
          )}
        </div>

        {/* Places Results Panel */}
        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0E1014]/95 flex flex-col overflow-hidden h-[420px] lg:h-[520px]">
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              {places.length > 0 ? `${places.length} Gyms Found` : 'Nearby Discovery'}
            </span>
            <span className="text-[10px] text-[#A1A8B3]">Google Places API (New)</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06] p-2">
            {places.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[#B8FF2C]">
                  <Navigation className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-white">
                  Search a city or tap Near Me
                </p>
                <p className="text-xs text-[#A1A8B3] max-w-xs leading-relaxed">
                  Real gym locations, opening hours, ratings, and live driving directions load on
                  demand to minimize API requests and cost.
                </p>
              </div>
            ) : (
              places.map((place) => {
                const active = place.id === selectedId;
                const activeRoute = route?.destinationId === place.id ? route : null;
                return (
                  <div
                    key={place.id}
                    onClick={() => void handleSelectPlace(place)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        void handleSelectPlace(place);
                      }
                    }}
                    className={`rounded-xl p-4 cursor-pointer transition-colors space-y-2.5 ${
                      active
                        ? 'bg-[#B8FF2C]/[0.08] border border-[#B8FF2C]/40'
                        : 'hover:bg-white/[0.03] border border-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-display text-sm font-bold text-white truncate">
                          {place.name}
                        </h4>
                        <p className="text-[11px] text-[#A1A8B3] mt-0.5 line-clamp-2">
                          {place.address}
                        </p>
                      </div>
                      {place.rating !== undefined && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-semibold text-white shrink-0">
                          <Star className="w-3 h-3 fill-[#B8FF2C] text-[#B8FF2C]" />
                          {place.rating.toFixed(1)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                      {typeof place.openNow === 'boolean' && (
                        <span className={place.openNow ? 'text-[#B8FF2C] font-medium' : 'text-red-400'}>
                          {place.openNow ? 'Open now' : 'Closed now'}
                        </span>
                      )}
                      {place.userRatingCount !== undefined && (
                        <span className="text-[#A1A8B3]">
                          {place.userRatingCount.toLocaleString('en-IN')} reviews
                        </span>
                      )}
                      {place.primaryType && (
                        <span className="text-[#A1A8B3]">{place.primaryType}</span>
                      )}
                    </div>

                    {active && (
                      <div className="pt-2 space-y-2 border-t border-white/10">
                        {activeRoute && (
                          <p className="text-xs font-semibold text-[#B8FF2C]">
                            Route: {(activeRoute.distanceMeters / 1000).toFixed(1)} km ·{' '}
                            {activeRoute.durationText}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={routeLoading}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDirections(place);
                            }}
                            className="h-8 px-3 rounded-lg bg-[#B8FF2C] hover:bg-[#CCFF5C] text-[#060608] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            {routeLoading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Navigation className="w-3.5 h-3.5" />
                            )}
                            Directions
                          </button>

                          {place.googleMapsUri && (
                            <a
                              href={place.googleMapsUri}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="h-8 px-3 rounded-lg border border-white/15 bg-white/[0.04] hover:border-[#B8FF2C]/50 text-[11px] font-medium text-white inline-flex items-center gap-1.5"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Google Maps
                            </a>
                          )}

                          {place.weekdayDescriptions && place.weekdayDescriptions.length > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowHours((prev) => !prev);
                              }}
                              className="h-8 px-2.5 rounded-lg text-[11px] font-medium text-[#A1A8B3] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Clock className="w-3 h-3" />
                              {showHours ? 'Hide hours' : 'Hours'}
                            </button>
                          )}
                        </div>

                        {showHours && place.weekdayDescriptions && (
                          <ul className="text-[11px] text-[#A1A8B3] space-y-0.5 bg-[#08090C] rounded-lg p-2.5 border border-white/10">
                            {place.weekdayDescriptions.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        )}

                        {(place.phone || place.website) && (
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#D4D8DF]">
                            {place.phone && (
                              <a
                                href={`tel:${place.phone.replace(/[^\d+]/g, '')}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 hover:text-[#B8FF2C]"
                              >
                                <Phone className="w-3 h-3 text-[#B8FF2C]" />
                                {place.phone}
                              </a>
                            )}
                            {place.website && (
                              <a
                                href={place.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 hover:text-[#B8FF2C]"
                              >
                                <Globe className="w-3 h-3 text-[#B8FF2C]" />
                                Website
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="px-4 py-2 border-t border-white/10 text-[10px] text-[#A1A8B3]/75 flex items-center justify-between">
            <span>Powered by Google Maps &amp; Places</span>
            <span>Real-time data · Cached 5 min</span>
          </div>
        </div>
      </div>
    </div>
  );
}
