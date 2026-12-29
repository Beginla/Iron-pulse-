// Safe, privacy-aware Google Analytics 4 (gtag.js) helper.
// Loads ONLY when VITE_GA_MEASUREMENT_ID is configured (never emits unnecessary requests).

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_ID_PATTERN = /^G-[A-Z0-9]{6,16}$/i;

let initializedId: string | null = null;

function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  return navigator.doNotTrack === '1' || (window as unknown as { doNotTrack?: string }).doNotTrack === '1';
}

export function getGaMeasurementId(): string {
  const raw = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined) || '';
  const trimmed = raw.trim();
  return GA_ID_PATTERN.test(trimmed) ? trimmed : '';
}

export function initAnalytics(overrideId?: string): boolean {
  if (typeof window === 'undefined' || isDoNotTrackEnabled()) return false;
  const candidate = (overrideId || getGaMeasurementId()).trim();
  if (!GA_ID_PATTERN.test(candidate)) return false;
  if (initializedId === candidate) return true;

  initializedId = candidate;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', candidate, {
    send_page_view: true,
    anonymize_ip: true,
  });

  if (!document.querySelector(`script[data-ga-id="${candidate}"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(candidate)}`;
    script.dataset.gaId = candidate;
    document.head.appendChild(script);
  }
  return true;
}

export function trackEvent(eventName: string, params: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined' || !window.gtag || !initializedId) return;
  try {
    window.gtag('event', eventName, params);
  } catch {
    // Non-blocking analytics
  }
}

export function trackCtaClick(label: string, location: string): void {
  trackEvent('cta_click', {
    cta_label: label,
    cta_location: location,
  });
}

export function trackGymDiscovery(action: 'search' | 'nearby' | 'reset', detail?: string): void {
  trackEvent('gym_discovery', {
    discovery_action: action,
    ...(detail ? { search_term: detail.slice(0, 80) } : {}),
  });
}

export function trackPlaceSelected(placeId: string, placeName: string): void {
  trackEvent('select_gym_place', {
    place_id: placeId.slice(0, 128),
    place_name: placeName.slice(0, 100),
  });
}

export function trackDirectionsClick(placeId: string, travelMode: string): void {
  trackEvent('get_directions', {
    place_id: placeId.slice(0, 128),
    travel_mode: travelMode,
  });
}

export function trackContactSubmit(status: 'success' | 'validation_error' | 'blocked'): void {
  trackEvent('contact_form_submit', {
    submission_status: status,
  });
}

export function trackEngagement(section: string): void {
  trackEvent('section_view', {
    section_name: section,
  });
}
