import { useState } from "react";
import { CalendarDays, ImagePlus, Plus } from "lucide-react";
import { useRemote } from "../hooks/useRemote.js";
import { useAdmin } from "../context/AdminContext.jsx";
import { adminApi } from "../services/adminApi.js";
import { Alert, PageHeading, Panel, SimpleTable, StatusPill } from "../components/ui.jsx";
import { popupImageUrl } from "../../components/SitePopup.jsx";

// Djibouti reste à UTC+3 toute l’année.
const offset = 3 * 60 * 60 * 1000;
const dateInput = (value) => value ? new Date(Date.parse(value) + offset).toISOString().slice(0, 16) : "";
const isoDate = (value) => value ? new Date(value + ":00+03:00").toISOString() : "";
const formatDate = (value) => value ? new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Djibouti", dateStyle: "medium", timeStyle: "short",
}).format(Date.parse(value)) : "";

const imageTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const maxImageSize = 40 * 1024 * 1024;

const emptyDraft = {
  title: "", description: "", imageUrl: "", imageAlt: "",
  actionUrl: "/blog", actionLabel: "", startsAt: "", endsAt: "",
};

export default function SitePopupPage() {
  const remote = useRemote("/site-popup");
  const { can } = useAdmin();
  const [draft, setDraft] = useState(null);
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [imageName, setImageName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const editable = can("centre.settings", "update");
  const settings = saved ?? remote.data;
  const publications = settings?.publications ?? [];
  const hasDraft = settings && Object.keys(emptyDraft).some((key) => settings.draft[key] !== emptyDraft[key]);
  const now = Date.now();
  const active = publications.findLast((item) => {
    const start = Date.parse(item.startsAt) || 0;
    return start <= now && !(item.cancelledAt && Date.parse(item.cancelledAt) <= start);
  });
  const publicationStatus = (item) => {
    if (item.cancelledAt) return "Retiré";
    if (Date.parse(item.startsAt) > now) return "Programmé";
    if (Date.parse(item.endsAt) <= now) return "Terminé";
    return item.id === active?.id ? "En ligne" : "Remplacé";
  };
  const endInvalid = Boolean(draft?.endsAt) && Date.parse(draft.endsAt) <= Math.max(now, Date.parse(draft.startsAt) || 0);
  const ready = !endInvalid && draft?.imageUrl.startsWith("/uploads/") && ["title", "description", "actionUrl", "endsAt"].every((key) => draft[key].trim());

  const setField = (key, value) => setDraft((current) => ({ ...current, [key]: value }));

  function field(key, label, maxLength, props) {
    return (
      <label>
        <span>{label}</span>
        <input {...props} maxLength={maxLength} value={draft[key]} onChange={(event) => setField(key, event.target.value)} />
      </label>
    );
  }

  async function run(work) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await work();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function save(action, publicationId) {
    return run(async () => {
      const next = await adminApi("/site-popup", {
        method: "PATCH",
        body: action === "unpublish" ? { action, publicationId } : { action, draft },
      });
      // Conserver les modifications en cours si l’on retire seulement l’annonce publiée.
      if (action === "publish") setDraft(null);
      if (action === "save") setDraft(next.draft);
      setSaved(next);
      setSuccess({
        save: "Brouillon enregistré.",
        publish: "Planning enregistré.",
        unpublish: "Pop-up retiré du site.",
      }[action]);
    });
  }

  function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    return run(async () => {
      if (!imageTypes.includes(file.type)) throw new Error("Choisissez une image PNG, JPG, WebP ou GIF.");
      if (file.size > maxImageSize) throw new Error("L’image dépasse la limite de 40 Mo.");
      const { url } = await adminApi("/site-popup/image", { method: "POST", file });
      setField("imageUrl", url);
      setImageName(file.name);
      setSuccess("Image importée.");
    });
  }

  function openEditor(value) {
    setError("");
    setSuccess("");
    setImageName("");
    setDraft({ ...value });
  }

  return (
    <div className="site-settings admin-form">
      <PageHeading title="Pop-up du site" description="Publiez une annonce illustrée à l’entrée du site public.">
        {editable && <button type="button" className="button" disabled={busy || Boolean(draft)} onClick={() => openEditor(emptyDraft)}>
          <Plus size={17} aria-hidden="true" /> Ajouter un nouveau pop-up
        </button>}
      </PageHeading>
      {!settings && remote.error && (
        <div>
          <Alert error={remote.error} />
          <button type="button" className="button button-outline" disabled={remote.busy} onClick={remote.reload}>Réessayer le chargement</button>
        </div>
      )}
      {!settings && remote.busy && <p role="status">Chargement du planning…</p>}
      <Alert error={error} success={success} />
      {settings && (
        <Panel
          title="Tous les pop-ups"
          subtitle="Dates affichées à l’heure de Djibouti"
          action={!draft && hasDraft && editable && (
            <button type="button" className="button button-outline" disabled={busy} onClick={() => openEditor(settings.draft)}>
              Modifier le dernier brouillon
            </button>
          )}
        >
          <SimpleTable
            className="site-popup-table"
            rows={[...publications].reverse()}
            empty={<p className="dashboard-zero">Aucun pop-up publié ou programmé.</p>}
            columns={[
              {
                label: "Image",
                render: (item) => <img className="site-popup-thumbnail" src={popupImageUrl(item.imageUrl)} alt={item.imageAlt} loading="lazy" />,
              },
              { label: "Titre", render: (item) => <strong>{item.title}</strong> },
              { label: "Début", render: (item) => formatDate(item.startsAt) || "Immédiat" },
              { label: "Fin", render: (item) => formatDate(item.endsAt) || "Sans date de fin" },
              {
                label: "Statut",
                render: (item) => {
                  const label = publicationStatus(item);
                  return <StatusPill status={label === "En ligne" ? "active" : "new"} label={label} />;
                },
              },
              {
                label: "Actions",
                render: (item) => editable && ["En ligne", "Programmé"].includes(publicationStatus(item)) ? (
                  <button type="button" className="button button-outline" disabled={busy} onClick={() => save("unpublish", item.id)}>
                    Retirer
                  </button>
                ) : "—",
              },
            ]}
          />
        </Panel>
      )}
      {draft && (
        <Panel title="Éditeur de pop-up" className="site-popup-editor">
          <fieldset disabled={!editable || busy}>
            <section className="site-popup-editor-section" aria-label="Contenu">
              <h3>Contenu</h3>
              {field("title", "Titre", 120, { autoFocus: true, placeholder: "Ex. : Inscriptions ouvertes" })}
              <label>
                <span>Description</span>
                <textarea rows={4} maxLength={500} value={draft.description} onChange={(event) => setField("description", event.target.value)} />
              </label>
              <div className="site-popup-form-grid">
                {field("actionUrl", "Destination du bouton", 1000, { placeholder: "/blog/mon-article ou /formations#cours" })}
                {field("actionLabel", "Libellé du bouton", 50, { placeholder: "Suivre" })}
              </div>
            </section>
            <section className="site-popup-editor-section" aria-label="Image">
              <h3>Image</h3>
              <div className="site-popup-image-editor">
                <div className="site-popup-image-fields">
                  <label>
                    <span>{draft.imageUrl.startsWith("/uploads/") ? "Remplacer l’image" : "Importer une image"}</span>
                    <input type="file" accept={imageTypes.join(",")} onChange={upload} aria-describedby="popup-image-help" />
                  </label>
                  <p className="editor-hint" id="popup-image-help">PNG, JPG, WebP ou GIF · 40 Mo maximum. L’import est obligatoire pour publier.</p>
                  {(imageName || draft.imageUrl.startsWith("/uploads/")) && (
                    <p role="status" className="editor-hint">{imageName ? `Image importée · ${imageName}` : "Image importée"}</p>
                  )}
                  {field("imageAlt", "Texte alternatif", 160)}
                </div>
                <div className="site-popup-image-preview">
                  {/^(?:\/(?!\/)|https?:\/\/)/i.test(draft.imageUrl) ? (
                    <img className="site-popup-admin-image" src={popupImageUrl(draft.imageUrl)} alt={draft.imageAlt} />
                  ) : (
                    <span><ImagePlus size={26} aria-hidden="true" /> Aperçu de l’image</span>
                  )}
                </div>
              </div>
            </section>
            <section className="site-popup-editor-section" aria-label="Planning">
              <h3><CalendarDays size={17} aria-hidden="true" /> Planning</h3>
              <p className="editor-hint">Heure de Djibouti (UTC+3). Laissez le début vide pour publier immédiatement. La fin est obligatoire.</p>
              <div className="site-popup-form-grid">
                <label>
                  <span>Début</span>
                  <input type="datetime-local" value={dateInput(draft.startsAt)} onChange={(event) => setField("startsAt", isoDate(event.target.value))} />
                </label>
                <label>
                  <span>Fin</span>
                  <input type="datetime-local" aria-invalid={endInvalid || undefined} aria-describedby={endInvalid ? "popup-date-error" : undefined} value={dateInput(draft.endsAt)} onChange={(event) => setField("endsAt", isoDate(event.target.value))} />
                </label>
              </div>
              {endInvalid && <p className="admin-error" id="popup-date-error">La fin doit être dans le futur et après le début.</p>}
              <div className="site-popup-date-shortcuts">
                {[4, 7, 10].map((days) => (
                  <button type="button" key={days} className="button button-outline"
                    onClick={() => setField("startsAt", isoDate(dateInput(new Date(Date.now() + days * 86400000).toISOString())))}>
                    Dans {days} jours
                  </button>
                ))}
              </div>
            </section>
          </fieldset>
          {editable && (
            <div className="site-popup-editor-footer">
              <button type="button" className="button button-outline" disabled={busy} onClick={() => setDraft(null)}>Fermer le formulaire</button>
              <div>
                <button type="button" className="button button-outline" disabled={busy} onClick={() => save("save")}>Enregistrer le brouillon</button>
                <button type="button" className="button" disabled={busy || !ready} onClick={() => save("publish")}>
                  {draft.startsAt && Date.parse(draft.startsAt) > Date.now() ? "Programmer" : "Publier sur le site"}
                </button>
              </div>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
