import { Router } from "express";
import { translatePublicData, languages } from '../data/languages.js';
import rateLimit from "express-rate-limit";
import { centre, departments } from "../data/catalogue.js";
import { siteContent } from "../data/siteContent.js";
import { createCoursesController } from "../controllers/courses.controller.js";
import { createRequestController } from "../controllers/requests.controller.js";
import {
  getPublicPortal,
  getStaticPortal,
} from "../services/platform.service.js";
import { submitAssessment } from "../controllers/assessment.controller.js";
import { SiteVisit } from "../models/system.models.js";
import { today } from "../services/dates.js";
import { mountPublicCard } from "./portal.routes.js";
import { getPublishedSitePopup } from "../services/site-popup.service.js";
import { getPublicCentre } from "../services/site.service.js";
import { siteDefaults } from "../data/siteSettings.js";

export function createApiRouter(dependencies) {
  const router = Router();
  router.use((req, res, next) => {
    if (req.method === 'GET' && ['/courses', '/centre', '/content', '/pages'].includes(req.path) && languages.includes(req.query.lang)) {
      const json = res.json.bind(res);
      res.set('Content-Language', req.query.lang);
      res.json = data => json(translatePublicData(data, req.query.lang));
    }
    next();
  });
  mountPublicCard(router);
  const courses = createCoursesController(dependencies);
  const createRequest = createRequestController(dependencies);
  const requestLimit = rateLimit({
    windowMs: 3_600_000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error:
        "Trop de demandes. Veuillez réessayer plus tard ou appeler le centre.",
    },
  });
  router.get("/health", (_req, res) =>
    res.set("Cache-Control", "no-store").json({
      status: "ok",
      registrationsAvailable: dependencies.isDatabaseReady(),
    }),
  );
  router.get("/site-popup", async (_req, res, next) => {
    try {
      res.set("Cache-Control", "no-store");
      res.json({ popup: dependencies.isDatabaseReady() ? await getPublishedSitePopup() : null });
    } catch (error) {
      next(error);
    }
  });
  router.get("/centre", async (_req,res,next)=>{try{res.json({centre:dependencies.isDatabaseReady()?await getPublicCentre():{...centre,...siteDefaults},departments});}catch(error){next(error);}});
  router.get("/content", (_req, res) => res.json(siteContent));
  router.get("/pages", async (_req, res, next) => {
    try {
      res.json(
        dependencies.isDatabaseReady()
          ? await getPublicPortal()
          : getStaticPortal(),
      );
    } catch (error) {
      next(error);
    }
  });
  router.get("/courses", courses.list);
  router.get("/courses/:id", courses.detail);
  router.post("/requests", requestLimit, createRequest);
  // Fréquentation : une vue par page affichée, une visite par session de
  // navigateur. Aucune adresse IP ni cookie n’est conservé.
  router.post(
    "/visits",
    rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: "draft-8", legacyHeaders: false }),
    async (req, res) => {
      const path = typeof req.body?.path === "string" ? req.body.path : "";
      if (!dependencies.isDatabaseReady() || !/^\/[\w\-/.]{0,119}$/.test(path) || path.startsWith("/admin"))
        return res.status(204).end();
      const day = today();
      try {
        await SiteVisit.updateOne(
          { _id: `${day}|${path}` },
          {
            $setOnInsert: { day, path },
            $inc: { views: 1, sessions: req.body.newSession === true ? 1 : 0 },
          },
          { upsert: true },
        );
      } catch {}
      res.status(204).end();
    },
  );
  router.post("/assessments/:id/attempts", requestLimit, submitAssessment);
  router.use("/admin", (_req, _res, next) => next("router"));
  router.use((_req, res) =>
    res.status(404).json({ error: "Route introuvable." }),
  );
  return router;
}
