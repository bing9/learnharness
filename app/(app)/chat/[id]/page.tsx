import { notFound } from "next/navigation";
import { ChatFromSeed } from "@/components/chat";
import { serializeSessionSeed } from "@/components/session-seed";
import { slotsConfigured } from "@/src/core";
import { compactionInFlight, firstComposerModel, getChat, isTurnRunning, projectNativePoseMessages, readDispatchJobStatuses, readSettingsRecord, turnFailure } from "@/src/server";
import { withUserScope } from "@/src/server";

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
	const view = await withUserScope(() => {
		const chat = getChat(id);
		if (!chat) return { chat: null, record: null, failure: undefined, running: false, compacting: false, seedJson: null };
		const record = readSettingsRecord();
		const running = isTurnRunning(chat.id);
		return {
			chat,
			record,
			failure: turnFailure(chat.id),
			running,
			compacting: compactionInFlight(chat.id),
			seedJson: serializeSessionSeed({
				// Same projection and JSON representation as GET /api/chats/[id].
				messages: projectNativePoseMessages(chat, running),
				jobs: readDispatchJobStatuses(chat.id),
				modelDisplay: firstComposerModel(record?.models, chat.settings),
			}),
		};
	});
	const { chat, record, failure, running, compacting, seedJson } = view;
	if (!chat || !seedJson) notFound();
	return (
		<ChatFromSeed
			key={chat.id}
			chatId={chat.id}
			title={chat.title}
			kind={chat.kind ?? "teach"}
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
