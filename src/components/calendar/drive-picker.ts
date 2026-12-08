"use client";

export type DrivePickerConfig = { clientId: string; apiKey: string; appId: string };

const loaded = new Map<string, Promise<void>>();
function loadScript(src: string) {
  if (!loaded.has(src))
    loaded.set(
      src,
      new Promise<void>((resolve, reject) => {
        const tag = document.createElement("script");
        tag.src = src;
        tag.async = true;
        tag.onload = () => resolve();
        tag.onerror = () => reject(new Error(`Couldn't load ${src}`));
        document.head.appendChild(tag);
      }),
    );
  return loaded.get(src)!;
}

let token: { value: string; expires: number } | null = null;

/** Asks Google for permission to open the files the person picks (drive.file: only those files). */
async function accessToken(clientId: string): Promise<string> {
  if (token && token.expires > Date.now() + 60_000) return token.value;
  await loadScript("https://accounts.google.com/gsi/client");
  const google = (window as any).google;
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: "https://www.googleapis.com/auth/drive.file",
      callback: (response: any) => {
        if (response.error || !response.access_token) return reject(new Error(response.error ?? "no token"));
        token = { value: response.access_token, expires: Date.now() + Number(response.expires_in ?? 3000) * 1000 };
        resolve(response.access_token);
      },
      error_callback: (err: any) => reject(new Error(err?.type ?? "closed")),
    });
    client.requestAccessToken({ prompt: token ? "" : undefined });
  });
}

/**
 * Opens Google's own file picker on the person's Drive (photos, with folders to browse) and resolves
 * to the picked photo's bytes, or null if they closed it. Nothing is kept by Sanchari.
 */
export async function pickFromDrive(config: DrivePickerConfig): Promise<Blob | null> {
  const oauth = await accessToken(config.clientId);
  await loadScript("https://apis.google.com/js/api.js");
  const gapi = (window as any).gapi;
  await new Promise<void>((resolve) => gapi.load("picker", resolve));
  const google = (window as any).google;
  const fileId = await new Promise<string | null>((resolve) => {
    const view = new google.picker.DocsView(google.picker.ViewId.DOCS_IMAGES).setIncludeFolders(true).setSelectFolderEnabled(false);
    const picker = new google.picker.PickerBuilder()
      .addView(view)
      .setOAuthToken(oauth)
      .setDeveloperKey(config.apiKey)
      .setAppId(config.appId)
      .setTitle("Choose a photo for your Sanchari calendar")
      .setCallback((data: any) => {
        const action = data[google.picker.Response.ACTION];
        if (action === google.picker.Action.PICKED) resolve(data[google.picker.Response.DOCUMENTS]?.[0]?.[google.picker.Document.ID] ?? null);
        else if (action === google.picker.Action.CANCEL) resolve(null);
      })
      .build();
    picker.setVisible(true);
  });
  if (!fileId) return null;
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${oauth}` },
  });
  if (!response.ok) throw new Error(`Drive said ${response.status}`);
  return response.blob();
}
