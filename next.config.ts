import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const sourceCommit = process.env.SOURCE_COMMIT?.trim();

const nextConfig: NextConfig = {
	output: "standalone",
	env: {
		// Inlined at build time for GET /version.json. Empty when the builder
		// does not pass SOURCE_COMMIT; the route then answers "unknown".
		BUILD_COMMIT:
			sourceCommit && sourceCommit !== "undefined" ? sourceCommit : "",
		BUILD_TIME: new Date().toISOString(),
	},
};

export default withSentryConfig(nextConfig, {
	sentryUrl: "https://errors.a14a.org",
	org: "a14a",
	project: "next-lm-chat",
	authToken: process.env.SENTRY_AUTH_TOKEN,
	silent: true,
	telemetry: false,
	release:
		process.env.SOURCE_COMMIT && process.env.SOURCE_COMMIT !== "undefined"
			? { name: process.env.SOURCE_COMMIT }
			: undefined,
	sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
	errorHandler: (e) =>
		console.warn("[sentry] sourcemap upload failed (non-fatal):", e),
});
