import { stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { ModuleSetting } from "../models/system.models.js";

const id = "site-popup";
const text = (max) => z.string().trim().max(max);
const safeUrl = text(1000).refine(
  (value) => !value || (!/[\\\s\u0000-\u001f]/.test(value) &&
    (/^\/(?!\/)/.test(value) || /^https?:\/\/[^/]/i.test(value))),
  "Utilisez un chemin local ou une URL HTTP(S).",
);
const draftSchema = z.object({
  title: text(120),
  description: text(500),
  imageUrl: safeUrl,
  imageAlt: text(160),
  actionUrl: safeUrl,
  actionLabel: text(50),
  startsAt: z.string().datetime({ offset: true }).or(z.literal("")).default(""),
  endsAt: z.string().datetime({ offset: true }).or(z.literal("")).default(""),
}).strict();
const updateSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), draft: draftSchema }).strict(),
  z.object({ action: z.literal("publish"), draft: draftSchema }).strict(),
  z.object({ action: z.literal("unpublish"), publicationId: z.string().uuid() }).strict(),
]);
const defaults = {
  title: "", description: "", imageUrl: "", imageAlt: "", actionUrl: "/blog", actionLabel: "", startsAt: "", endsAt: "",
};


function publications(data) {
  return [...(data?.publications ?? []), ...(data?.published ? [data.published] : [])]
    .sort((a, b) => (Date.parse(a.startsAt) || 0) - (Date.parse(b.startsAt) || 0));
}

function settings(data) {
  return { draft: { ...defaults, ...data?.draft }, publications: publications(data) };
}

export async function getSitePopup() {
  const item = await ModuleSetting.findById(id).lean();
  return settings(item?.data);
}

export async function getPublishedSitePopup(now = Date.now()) {
  const item = await ModuleSetting.findById(id).select("data").lean();
  const items = publications(item?.data);
  const latest = items.findLast((item) => {
    const start = Date.parse(item.startsAt) || 0;
    return start <= now && !(item.cancelledAt && Date.parse(item.cancelledAt) <= start);
  });
  return latest && !latest.cancelledAt && (!latest.endsAt || Date.parse(latest.endsAt) > now) ? latest : null;
}

export async function updateSitePopup(body, user) {
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return { error: parsed.error.issues.map(({ message }) => message).join(" · ") };
  const { action, draft, publicationId } = parsed.data;
  const fields = { updatedBy: user.name };
  if (draft) fields["data.draft"] = draft;
  const update = { $set: fields };

  if (action === "publish") {
    if (!draft.title || !draft.description || !draft.imageUrl || !draft.actionUrl) {
      return { error: "Renseignez un titre, une description, une image et une destination avant de publier." };
    }
    const image = /^\/uploads\/[0-9a-f-]{36}\.(png|jpg|webp|gif)$/.test(draft.imageUrl)
      ? await stat(new URL(".." + draft.imageUrl, import.meta.url)).catch(() => null)
      : null;
    if (!image?.isFile()) return { error: "Importez une image depuis votre appareil avant de publier." };
    const now = Date.now();
    const starts = draft.startsAt ? Date.parse(draft.startsAt) : now;
    const ends = Date.parse(draft.endsAt);
    if (!(ends > Math.max(now, starts))) {
      return { error: "La fin doit être dans le futur et après le début." };
    }
    update.$push = {
      "data.publications": {
        ...draft, id: randomUUID(), startsAt: new Date(starts).toISOString(), endsAt: new Date(ends).toISOString(),
      },
    };
  }

  if (action === "unpublish") {
    const existing = await ModuleSetting.findById(id).select("data.published").lean();
    if (existing?.data?.published?.id === publicationId) {
      fields["data.published"] = null;
    } else {
      // Conserver la date de début pour éviter de réafficher une annonce remplacée.
      return removePublication(publicationId, user);
    }
  }
  const item = await ModuleSetting.findByIdAndUpdate(id, update, { new: true, upsert: true }).lean();
  return settings(item.data);
}

async function removePublication(publicationId, user) {
  const now = new Date().toISOString();
  const item = await ModuleSetting.findOneAndUpdate(
    { _id: id, "data.publications": { $elemMatch: { id: publicationId, cancelledAt: { $exists: false } } } },
    { $set: { updatedBy: user.name, "data.publications.$.cancelledAt": now } },
    { new: true },
  ).lean();
  return item ? settings(item.data) : { error: "Cette publication est introuvable." };
}
