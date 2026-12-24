/** Which "put it on your phone" instructions this browser needs. */
export type InstallKind = "none" | "in-app" | "iphone" | "android";

export function installKind(userAgent: string, touchPoints: number, standalone: boolean): InstallKind {
  if (standalone) return "none";
  const iphone = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);
  if (!iphone && !/Android/.test(userAgent)) return "none";
  // Links opened inside Facebook, Messenger and the like can't add anything to the phone.
  if (/FBAN|FBAV|FB_IAB|Instagram|Line\/|; wv\)/.test(userAgent)) return "in-app";
  return iphone ? "iphone" : "android";
}
