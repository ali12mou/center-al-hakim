import test from "node:test";
import assert from "node:assert/strict";
import { isTransientMailError } from "../services/mail.service.js";

// Seules les coupures réseau sont réessayées, jamais un refus d’authentification.
test("SMTP : erreurs réseau réessayées, refus non réessayés", () => {
  assert.equal(isTransientMailError({ code: "EDNS", message: "getaddrinfo ENOTFOUND smtp.gmail.com" }), true);
  assert.equal(isTransientMailError({ message: "getaddrinfo ENOTFOUND smtp.gmail.com" }), true);
  assert.equal(isTransientMailError({ code: "ETIMEDOUT" }), true);
  assert.equal(isTransientMailError({ code: "ECONNECTION" }), true);
  assert.equal(isTransientMailError({ code: "EAUTH", message: "Invalid login" }), false);
  assert.equal(isTransientMailError({ code: "EENVELOPE", message: "Recipient rejected" }), false);
});
