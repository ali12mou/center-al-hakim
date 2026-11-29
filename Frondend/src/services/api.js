// L’interface ne possède pas les données métier : elle les demande au Backend.
const baseUrl = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
import { translatePublicData } from '../../../Backend/data/languages.js';
import { trackLoading } from "./loading.js";

async function get(path, language) {
  const response = await fetch(`${baseUrl}/api${path}${language ? `?lang=${encodeURIComponent(language)}` : ''}`, {
    signal: AbortSignal.timeout(5000),
  });
  if (
    !response.ok ||
    !response.headers.get("content-type")?.includes("application/json")
  )
    throw new Error("API indisponible");
  return response.json();
}

export const getSiteData = (language = "fr") =>
  trackLoading(loadSiteData(language));

async function loadSiteData(language) {
  try {
    const [catalogue, centreData, content, health, portal] = await Promise.all([
      get("/courses", language),
      get("/centre", language),
      get("/content", language),
      get("/health"),
      get("/pages", language),
    ]);
    return translatePublicData({
      ...catalogue,
      ...centreData,
      content,
      registrationsAvailable: health.registrationsAvailable,
      portal,
    }, language);
  } catch {
    // L’aperçu hébergé utilise un export PUBLIC créé par le Backend au build.
    // Il ne simule jamais un enregistrement dans MongoDB.
    const response = await fetch("/catalogue.json");
    if (!response.ok)
      throw new Error("Impossible de charger le site. Veuillez réessayer.");
    return translatePublicData({ ...(await response.json()), registrationsAvailable: false }, language);
  }
}

export async function submitAssessment(id, data) {
  const response = await fetch(`${baseUrl}/api/assessments/${id}/attempts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(
      result.error || "L’évaluation ne peut pas être enregistrée.",
    );
  return result;
}

export async function sendRequest(data) {
  const response = await fetch(`${baseUrl}/api/requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10000),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "Votre demande n’a pas pu être envoyée.");
  return result;
}

// Fréquentation anonyme : une vue par page, une visite par session de
// navigateur. Aucun cookie, aucune donnée personnelle ; une erreur est ignorée.
export function recordVisit(path) {
  let newSession = false;
  try {
    newSession = !sessionStorage.getItem("ah-visit");
    sessionStorage.setItem("ah-visit", "1");
  } catch {}
  fetch(`${baseUrl}/api/visits`, {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, newSession }),
  }).catch(() => {});
}
