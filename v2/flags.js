/** The 2.0 interface. Off returns the 1.x navigators unchanged. */
export const V2_UI = true;

/**
 * Sample data for screens whose server side does not exist yet. Off unless the
 * build asks for it, so a release can never show invented records.
 * Literal property access: Expo inlines EXPO_PUBLIC_* at build time.
 */
export const SAMPLE_DATA = process.env.EXPO_PUBLIC_V2_SAMPLE_DATA === '1';
