/**
 * Thread list component with per-thread delete
 */

import type { FunctionalComponent } from "preact";
import { computed } from "@preact/signals";
import { conversations } from "../../lib/chat/store";

interface ThreadListProps {
	activeThreadId: string | null;
	onSelect: (threadId: string) => void;
	onDelete: (threadId: string) => void;
}

const formatDate = (timestamp: number): string => {
	try {
		return new Intl.DateTimeFormat("en", {
			month: "short",
			day: "numeric",
			hour: "2-digit",
			minute: "2-digit"
		}).format(new Date(timestamp));
	} catch {
		return "";
	}
};

const sortedConversations = computed(() => {
	const convArray = Array.from(conversations.value.values());
	return convArray.sort((a, b) => b.updated_at - a.updated_at);
});

export const ThreadList: FunctionalComponent<ThreadListProps> = ({
	activeThreadId,
	onSelect,
	onDelete
}) => {
	const threads = sortedConversations.value;

	if (threads.length === 0) {
		return (
			<div class="chat-thread-empty">
				No conversations yet.
			</div>
		);
	}

	return (
		<ul class="chat-thread-list">
			{threads.map((thread) => (
				<li key={thread.id} class="chat-thread-item">
					<button
						type="button"
						class={`chat-thread-button ${
							thread.id === activeThreadId ? "active" : ""
						}`}
						onClick={() => onSelect(thread.id)}
					>
						<div class="chat-thread-title">
							{thread.title || "Untitled"}
						</div>
						<div class="chat-thread-meta">
							{formatDate(thread.updated_at)}
						</div>
					</button>
					<button
						type="button"
						class="chat-thread-delete"
						aria-label={`Delete conversation ${thread.title || "Untitled"}`}
						title="Delete conversation"
						onClick={(e) => {
							e.stopPropagation();
							onDelete(thread.id);
						}}
					>
						<i class="fa-regular fa-trash-can" aria-hidden="true" />
					</button>
				</li>
			))}
		</ul>
	);
};
