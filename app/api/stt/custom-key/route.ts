import { customSttKeyGet, customSttKeyMutation, withUser } from "@/src/server";

export const dynamic = "force-dynamic";

// Account-scoped: the custom engine's base URL is read from the account's dictation settings.
export const GET = withUser(function GET(request: Request) {
	return customSttKeyGet(request);
});

export const PUT = withUser(function PUT(request: Request) {
	return customSttKeyMutation(request);
});

export const DELETE = withUser(function DELETE(request: Request) {
	return customSttKeyMutation(request);
});
