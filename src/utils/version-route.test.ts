/// <reference types="bun" />

import { afterEach, beforeEach, expect, test } from "bun:test";
import { GET } from "../app/version.json/route";

const KEYS = ["BUILD_COMMIT", "BUILD_TIME", "SOURCE_COMMIT"] as const;
const saved: Record<string, string | undefined> = {};

beforeEach(() => {
	for (const key of KEYS) {
		saved[key] = process.env[key];
		delete process.env[key];
	}
});

afterEach(() => {
	for (const key of KEYS) {
		if (saved[key] === undefined) delete process.env[key];
		else process.env[key] = saved[key];
	}
});

test("version.json answers unknown and null without build values", async () => {
	const res = await GET();
	expect(res.status).toBe(200);
	expect(res.headers.get("content-type")).toBe("application/json");
	expect(res.headers.get("cache-control")).toBe("no-store");
	expect(await res.json()).toEqual({ commit: "unknown", builtAt: null });
});

test("version.json reports the build commit and time, and nothing else", async () => {
	process.env.BUILD_COMMIT = "a".repeat(40);
	process.env.BUILD_TIME = "2026-12-12T10:00:00.000Z";
	expect(await (await GET()).json()).toEqual({
		commit: "a".repeat(40),
		builtAt: "2026-12-12T10:00:00.000Z",
	});
});

test("version.json treats blank and literal undefined as unset", async () => {
	for (const value of ["", "   ", "undefined"]) {
		process.env.BUILD_COMMIT = value;
		expect((await (await GET()).json()).commit).toBe("unknown");
	}
});

test("version.json falls back to the commit set on the running container", async () => {
	process.env.SOURCE_COMMIT = "b".repeat(40);
	expect((await (await GET()).json()).commit).toBe("b".repeat(40));
	process.env.BUILD_COMMIT = "a".repeat(40);
	expect((await (await GET()).json()).commit).toBe("a".repeat(40));
});
