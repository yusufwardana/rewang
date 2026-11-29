export type ConsentPublishOutcome = "saved" | "definitive-failure" | "uncertain-failure";

const DEFINITIVE_CONSENT_ERROR_CODES = new Set(["22023", "P0002", "42501"]);

export function isDefinitiveConsentPublishError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error && typeof error.code === "string" ? error.code : "";
  return DEFINITIVE_CONSENT_ERROR_CODES.has(code);
}

export function shouldRemoveUnattachedBulkConsent(outcomes: ConsentPublishOutcome[]): boolean {
  return outcomes.length > 0 && outcomes.every(outcome => outcome === "definitive-failure");
}

export function isConsentCleanupConfirmed(error: unknown): boolean {
  return error == null;
}
