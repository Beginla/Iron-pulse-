// Lazy Google reCAPTCHA v3 loader for public contact form protection.
// Loads ONLY when VITE_RECAPTCHA_SITE_KEY is configured and user submits the form.

interface GrecaptchaClient {
  ready: (cb: () => void) => void;
  execute: (siteKey: string, opts: { action: string }) => Promise<string>;
}

declare global {
  interface Window {
    grecaptcha?: GrecaptchaClient;
  }
}

let loadPromise: Promise<boolean> | null = null;

export function getRecaptchaSiteKey(overrideKey?: string): string {
  const raw = overrideKey || (import.meta.env.VITE_RECAPTCHA_SITE_KEY as string | undefined) || '';
  return raw.trim();
}

export function loadRecaptchaScript(siteKey: string): Promise<boolean> {
  if (typeof window === 'undefined' || !siteKey) return Promise.resolve(false);
  if (window.grecaptcha?.execute) return Promise.resolve(true);
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-recaptcha-loader="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.grecaptcha?.execute)), { once: true });
      existing.addEventListener(
        'error',
        () => {
          existing.remove();
          loadPromise = null;
          resolve(false);
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.defer = true;
    script.dataset.recaptchaLoader = 'true';
    script.onload = () => resolve(Boolean(window.grecaptcha?.execute));
    script.onerror = () => {
      script.remove();
      loadPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}

export async function executeRecaptcha(
  action: string,
  overrideSiteKey?: string,
): Promise<string | null> {
  const siteKey = getRecaptchaSiteKey(overrideSiteKey);
  if (!siteKey) return null;

  const ready = await loadRecaptchaScript(siteKey);
  if (!ready || !window.grecaptcha) return null;

  return new Promise<string | null>((resolve) => {
    window.grecaptcha?.ready(() => {
      window.grecaptcha
        ?.execute(siteKey, { action })
        .then((token) => resolve(token || null))
        .catch(() => resolve(null));
    });
  });
}
