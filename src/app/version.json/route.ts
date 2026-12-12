/**
 * Public build identity: which commit is running. Read by deploy checks to
 * confirm that a merge reached production. No auth, no secrets, two fields.
 *
 * BUILD_COMMIT and BUILD_TIME are inlined at build time by next.config.ts
 * (from SOURCE_COMMIT, which Coolify passes to the Docker build).
 */

export const dynamic = "force-dynamic";

/** Blank, whitespace-only and a literal "undefined" all mean unset. */
function clean(value: string | undefined): string | undefined {
	const trimmed = (value ?? "").trim();
	return trimmed && trimmed !== "undefined" ? trimmed : undefined;
}

export async function GET(): Promise<Response> {
	const body = {
		commit: clean(process.env.BUILD_COMMIT) ?? "unknown",
		builtAt: clean(process.env.BUILD_TIME) ?? null,
	};

	return new Response(JSON.stringify(body), {
		status: 200,
		headers: {
			"content-type": "application/json",
			"cache-control": "no-store",
		},
	});
}
