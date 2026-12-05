import { pluginTransport, withOwnerAccount } from "@/src/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Accounts (fork, 2026-11-21): plugins are the owner account's; others see none.
const NO_PLUGINS = () => Response.json({ plugins: [], directory: "", conflicts: [] }, { headers: { "Cache-Control": "no-store" } });
export const GET = withOwnerAccount(() => pluginTransport.list(), NO_PLUGINS);
export const POST = withOwnerAccount((request: Request) => pluginTransport.refresh(request));
// Upstream 0.8.0 adds PUT (community plugin catalog enable); same owner-only
// gate as the other plugin mutations (non-owners get the default 403).
export const PUT = withOwnerAccount((request: Request) => pluginTransport.setCommunityEnabled(request));
