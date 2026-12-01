import { useEffect, useState } from "react";
import { Download, Smartphone, TabletSmartphone } from "lucide-react";
import Dialog from "./Dialog.jsx";
// Mêmes valeurs par défaut que Backend/data/siteSettings.js (mobileAppDefaults).
const mobileAppDefaults = { androidUrl: "/downloads/AL-HAKIM-CENTER.apk", iosUrl: "" };
import "./app-download.css";

// Téléchargement de l’application AL-HAKIM CENTER (espace étudiant).
// Les liens viennent des Paramètres du site ; sans lien iOS publié, les
// visiteurs iPhone reçoivent la marche à suivre pour installer l’espace
// étudiant depuis Safari.
function useAppLinks(links) {
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (links) return;
    let live = true;
    fetch(`${(import.meta.env.VITE_API_URL || "").replace(/\/$/, "")}/api/centre`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => live && setLoaded(data?.centre?.mobileApp || null))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [links]);
  return { ...mobileAppDefaults, ...(links || loaded) };
}

export function AppDownloadPanel({ links, className = "" }) {
  const { androidUrl, iosUrl } = useAppLinks(links);
  const [iosHelp, setIosHelp] = useState(false);
  const onStudentSpace = typeof window !== "undefined" && window.location.pathname.startsWith("/etudiant");
  return (
    <section className={`app-download ${className}`} aria-labelledby="app-download-title">
      <div className="app-download-head">
        <span className="app-download-icon">
          <Smartphone size={22} aria-hidden="true" />
        </span>
        <div>
          <h2 id="app-download-title">Téléchargez l’application AL-HAKIM CENTER</h2>
          <p>Votre espace étudiant dans votre poche : cours, suivi, paiements et annonces.</p>
        </div>
      </div>
      <div className="app-download-actions">
        {androidUrl && (
          <a className="app-store-button" href={androidUrl} download={androidUrl.endsWith(".apk") ? "AL-HAKIM-CENTER.apk" : undefined} target={androidUrl.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
            <Download size={20} aria-hidden="true" />
            <span>
              <small>Télécharger pour</small>
              <strong>Android (APK)</strong>
            </span>
          </a>
        )}
        {iosUrl ? (
          <a className="app-store-button" href={iosUrl} target="_blank" rel="noopener noreferrer">
            <TabletSmartphone size={20} aria-hidden="true" />
            <span>
              <small>Télécharger pour</small>
              <strong>iPhone (iOS)</strong>
            </span>
          </a>
        ) : (
          <button type="button" className="app-store-button" aria-expanded={iosHelp} onClick={() => setIosHelp(!iosHelp)}>
            <TabletSmartphone size={20} aria-hidden="true" />
            <span>
              <small>Installer sur</small>
              <strong>iPhone (iOS)</strong>
            </span>
          </button>
        )}
      </div>
      {iosHelp && !iosUrl && (
        <p className="app-download-note" role="status">
          Sur iPhone, ouvrez l’espace étudiant dans Safari, touchez Partager puis « Sur l’écran d’accueil ». L’application s’installe comme une application classique.
          {!onStudentSpace && (
            <>
              {" "}
              <a href="/etudiant">Ouvrir l’espace étudiant</a>
            </>
          )}
        </p>
      )}
      {androidUrl?.endsWith(".apk") && (
        <p className="app-download-note">Sur Android, autorisez l’installation depuis cette source si votre téléphone le demande.</p>
      )}
    </section>
  );
}

// Bouton compact placé à côté du logo du site.
export function AppDownloadButton({ links }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="app-download-trigger" onClick={() => setOpen(true)} title="Télécharger l’application AL-HAKIM CENTER" aria-label="Télécharger l’application AL-HAKIM CENTER">
        <Smartphone size={17} aria-hidden="true" />
        <span>
          <small>Espace étudiant</small>
          <strong>Télécharger l’application</strong>
        </span>
      </button>
      {open && (
        <Dialog title="Téléchargez l’application AL-HAKIM CENTER" onClose={() => setOpen(false)} className="app-download-dialog">
          <AppDownloadPanel links={links} />
        </Dialog>
      )}
    </>
  );
}
