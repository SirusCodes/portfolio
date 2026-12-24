/**
 * Slide-over chat history drawer inside the floating widget
 */

import type { FunctionalComponent } from "preact";
import {
	currentConversationId,
	newConversation,
	switchConversation,
	deleteConversation,
	clearHistory,
	isSidebarOpen,
	toggleSidebar
} from "../../lib/chat/store";
import { ThreadList } from "./ThreadList";

export const Sidebar: FunctionalComponent = () => {
	const handleNewThread = () => {
		newConversation();
	};

	const handleClearHistory = () => {
		clearHistory();
		toggleSidebar();
	};

	const handleSelectThread = (threadId: string) => {
		switchConversation(threadId);
	};

	const handleDeleteThread = (threadId: string) => {
		deleteConversation(threadId);
	};

	const sidebarClass = `chat-sidebar ${isSidebarOpen.value ? "open" : ""}`;

	return (
		<aside class={sidebarClass} aria-label="Chat history">
			<div class="chat-sidebar-header">
				<div class="chat-sidebar-title">History</div>
				<button
					class="chat-icon-button"
					type="button"
					aria-label="Close history"
					title="Close history"
					onClick={toggleSidebar}
				>
					<i class="fa-solid fa-xmark" aria-hidden="true" />
				</button>
			</div>

			<div class="chat-sidebar-actions">
				<button
					class="chat-button"
					type="button"
					onClick={handleNewThread}
				>
					<i class="fa-solid fa-plus" aria-hidden="true" /> New chat
				</button>
				<button
					class="chat-button subtle"
					type="button"
					onClick={handleClearHistory}
				>
					Clear
				</button>
			</div>

			<ThreadList
				activeThreadId={currentConversationId.value}
				onSelect={handleSelectThread}
				onDelete={handleDeleteThread}
			/>
		</aside>
	);
};
