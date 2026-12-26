import { notFound } from "next/navigation";
import { ChatFromSeed } from "@/components/chat";
import { serializeSessionSeed } from "@/components/session-seed";
import { hasNoBoundRecord, isPluginRecordBoundPractice, slotsConfigured } from "@/src/core";
import { classifyChatSessionKind, compactionInFlight, firstComposerModel, getChat, isTurnRunning, projectChatClientMessages, readDispatchJobStatuses, readSettingsRecord, sessionKindHost, sessionKindUnavailableReason, sessionShape, turnFailure, withUserScope } from "@/src/server";

export const dynamic = "force-dynamic";

export default async function ChatPage({
	params,
	searchParams,
}: {
	params: Promise<{ id: string }>;
	searchParams: Promise<{ prompt?: string }>;
}) {
	const [{ id }, { prompt }] = await Promise.all([params, searchParams]);
	// Every read below is account-scoped: pages never pass through withUser,
	// and an unscoped read sees the empty base root (404 on a live chat).
	const view = await withUserScope(async () => {
		const initial = getChat(id);
		if (!initial) return null;
		const needsHost = initial.kind !== undefined && initial.kind !== "teach" && initial.kind !== "practice";
		const host = needsHost ? await sessionKindHost() : null;
		const chat = needsHost ? getChat(id) : initial;
		if (!chat) return null;
		// The persistent setup CTA's seed (BYOK, owner 2026-09-22): slotsConfigured
		// over the settings record, server-read — the same gate home/new read. The
		// server's 503 stays the truth; this only decides whether the pill rides.
		const record = readSettingsRecord();
		// Plugin session kinds (stage B, P5): unavailable → the view opens read-only.
		const sessionKind = classifyChatSessionKind(chat, host);
		const running = isTurnRunning(chat.id);
		return {
			chat,
			record,
			failure: turnFailure(chat.id),
			running,
			compacting: compactionInFlight(chat.id),
			initialKindUnavailable: sessionKind.status === "unavailable" ? sessionKindUnavailableReason(sessionKind) : undefined,
			initialShape: sessionShape(sessionKind),
			initialKindAppearance: sessionKind.status === "plugin" ? { label: sessionKind.definition.label, icon: sessionKind.definition.icon } : undefined,
			pluginRecordBoundPractice: isPluginRecordBoundPractice(chat),
			hasRecord: chat.kind !== "practice" && !hasNoBoundRecord(chat),
			seedJson: serializeSessionSeed({
				// Same projection and JSON representation as GET /api/chats/[id].
				messages: projectChatClientMessages(chat, running).messages,
				jobs: readDispatchJobStatuses(chat.id),
				modelDisplay: firstComposerModel(record?.models, chat.settings),
			}),
		};
	});
	if (!view) notFound();
	const { chat, record, failure, running, compacting, seedJson } = view;
	return (
		<ChatFromSeed
			key={chat.id}
			chatId={chat.id}
			title={chat.title}
			kind={chat.kind ?? "teach"}
			{...(view.initialKindUnavailable ? { initialKindUnavailable: view.initialKindUnavailable } : {})}
			initialShape={view.initialShape}
			initialKindAppearance={view.initialKindAppearance}
			pluginRecordBoundPractice={view.pluginRecordBoundPractice}
			hasRecord={view.hasRecord}
			seedJson={seedJson}
			initialError={failure}
			initialConfigured={slotsConfigured(record?.models)}
			initialPrompt={prompt}
			// A teacher turn that outlived its client: the remounted view must
			// attach (busy shimmer + poll), never resurrect the stale record.
			initiallyInFlight={running}
			initiallyCompacting={compacting}
		/>
	);
}
