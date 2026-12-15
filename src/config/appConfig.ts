/**
 * Central application branding & personalization config.
 * Change DEFAULT_APP_TITLE to "Find Min Næste Bil" in one line when publishing broadly.
 */
export const APP_CONFIG = {
  /** Primary page heading & document title (default while testing with Ronni). */
  DEFAULT_APP_TITLE: "Find Ronni's næste bil",
  /** Fallback generic product name for metadata & sharing. */
  GENERIC_APP_NAME: 'Find Min Næste Bil',
  /** Concise Danish tagline shown beneath the main heading. */
  SUBTITLE_DA:
    'Vælg det der faktisk betyder noget i hverdagen — og se de kloge kompromiser der sparer dig tusindvis af kroner.',
  /** URL query parameter that personalizes the heading, e.g. ?navn=Daniel */
  NAME_QUERY_PARAM: 'navn',
} as const;

/**
 * Formats a personalized Danish heading when ?navn=<Navn> is provided in the URL,
 * otherwise returns APP_CONFIG.DEFAULT_APP_TITLE ("Find Ronni's næste bil").
 */
export function getAppTitle(search?: string): string {
  const query =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';

  if (!query) {
    return APP_CONFIG.DEFAULT_APP_TITLE;
  }

  try {
    const params = new URLSearchParams(query);
    const rawName = params.get(APP_CONFIG.NAME_QUERY_PARAM)?.trim();
    if (!rawName) {
      return APP_CONFIG.DEFAULT_APP_TITLE;
    }

    // Sanitize to safe display length
    const cleanName = rawName.slice(0, 32);
    const endsWithS = /[sxz]$/i.test(cleanName);
    const possessive = endsWithS ? `${cleanName}'` : `${cleanName}s`;
    return `Find ${possessive} næste bil`;
  } catch {
    return APP_CONFIG.DEFAULT_APP_TITLE;
  }
}
