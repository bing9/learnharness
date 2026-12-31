/**
 * Accounts port: dictation routes that read the account's settings run inside the account (withUser).
 * Upstream's batch transcription (#1190) checks a recording against the dictation settings and the custom
 * engine's key route reads its base URL from them; outside an account both read the base data root.
 * The local-model routes stay unwrapped: the models folder is machine-wide (config.ts DICTATION_MODELS_DIR).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";

const ROUTES = ["app/api/stt/token/route.ts", "app/api/stt/custom-key/route.ts", "app/api/stt/transcribe/[engine]/route.ts"];

describe("dictation routes that read settings run inside the account", () => {
	for (const r of ROUTES)
		it(r, () => {
			const s = fs.readFileSync(r, "utf-8");
			const handlers = [...s.matchAll(/export (?:async function|function|const) (GET|POST|PUT|DELETE|PATCH)\b[^\n]*/g)].map((m) => m[0]);
			assert.ok(handlers.length > 0, "has handlers");
			for (const h of handlers) assert.match(h, /= withUser\(/, `${h} is wrapped`);
		});
});
