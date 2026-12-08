import "server-only";

export type DrivePickerConfig = { clientId: string; apiKey: string; appId: string };

/**
 * Settings for "From your Google Drive" in the calendar's photo picker. Uses the same OAuth client as
 * Sign in with Google, plus a browser API key (GOOGLE_PICKER_API_KEY) and the Cloud project number
 * (GOOGLE_CLOUD_PROJECT_NUMBER). Without all three the button stays hidden.
 */
export function drivePickerConfig(): DrivePickerConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const apiKey = process.env.GOOGLE_PICKER_API_KEY?.trim();
  const appId = process.env.GOOGLE_CLOUD_PROJECT_NUMBER?.trim();
  if (!clientId || !apiKey || !appId || !/^\d+$/.test(appId)) return null;
  return { clientId, apiKey, appId };
}
