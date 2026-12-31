import { batchTranscriptionPost, withUser } from "@/src/server";

export const dynamic = "force-dynamic";

// Account-scoped: a recording is checked against the account's dictation settings.
export const POST = withUser(async function POST(request: Request, ctx: { params: Promise<{ engine: string }> }) {
	return batchTranscriptionPost(request, (await ctx.params).engine);
});
