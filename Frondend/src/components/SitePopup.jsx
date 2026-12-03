import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import Dialog from "./Dialog.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import "./site-popup.css";

const baseUrl = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const dismissedKey = "alhakim.sitePopup.dismissed";
const seenKey = "alhakim.sitePopup.seen";

export function popupImageUrl(url) {
  return url.startsWith("/uploads/") ? baseUrl + url : url;
}

function browserStorage(area, key, value) {
  try {
    return value === undefined
      ? window[area].getItem(key)
      : window[area].setItem(key, value);
  } catch {
    return null;
  }
}

export default function SitePopup({ ready }) {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const [current, setCurrent] = useState(null);
  const [seen, setSeen] = useState(null);
  const isPublic = !/^\/(admin|etudiant|marketings)(\/|$)/i.test(pathname);

  useEffect(() => {
    if (!isPublic) return;
    const controller = new AbortController();
    const refresh = () => fetch(baseUrl + "/api/site-popup", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!controller.signal.aborted) setCurrent(data?.popup ?? null);
      })
      .catch(() => {});
    refresh();
    const interval = setInterval(refresh, 15000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [isPublic]);

  useEffect(() => {
    if (!current?.endsAt) return;
    const delay = Date.parse(current.endsAt) - Date.now();
    if (delay > 2147483647) return;
    const timer = setTimeout(() => setCurrent((item) => item?.id === current.id ? null : item),
      Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [current]);

  if (!isPublic || !ready || !current || (current.endsAt && Date.parse(current.endsAt) <= Date.now()) || seen === current.id ||
    browserStorage("localStorage", dismissedKey) === current.id ||
    browserStorage("sessionStorage", seenKey) === current.id) return null;

  function close() {
    browserStorage("sessionStorage", seenKey, current.id);
    setSeen(current.id);
  }

  return (
    <Dialog
      portal
      className="site-popup"
      title={current.title}
      onClose={close}
      media={<img className="site-popup-image" src={popupImageUrl(current.imageUrl)} alt={current.imageAlt} />}
    >
      <p className="site-popup-description">{current.description}</p>
      <div className="site-popup-actions">
        <a className="button" href={current.actionUrl} onClick={close}>
          {current.actionLabel || t("Suivre")} <ArrowUpRight size={17} aria-hidden="true" />
        </a>
        <button className="button button-outline" type="button" onClick={() => {
          browserStorage("localStorage", dismissedKey, current.id);
          close();
        }}>
          {t("Ne plus afficher")}
        </button>
      </div>
    </Dialog>
  );
}
