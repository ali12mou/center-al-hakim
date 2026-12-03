import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../app.js";

test("password recovery routes require authentication", async (t) => {
  const server = createApp({ isDatabaseReady: () => true }).listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  for (const path of ["/forgot", "/forgot/verify", "/forgot/reset"]) {
    const response = await fetch(origin + "/api/admin/auth" + path, {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(response.status, 401, path);
  }
});
