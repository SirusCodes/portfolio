/**
 * Compact floating chat header with history toggle, new chat, expand, and close controls
 */

import type { FunctionalComponent } from "preact";
import {
	isSidebarOpen,
	isStreaming,
	toggleSidebar,
	toggleWidgetExpanded
} from "../../lib/chat/store";

interface ChatHeaderProps {
	onClose: () => void;
	onNewChat: () => void;
	showExpandToggle: boolean;
	expanded: boolean;
}

export const ChatHeader: FunctionalComponent<ChatHeaderProps> = ({
	onClose,
	onNewChat,
	showExpandToggle,
	expanded
}) => {
	return (
		<header class="chat-header">
			<button
				class="chat-icon-button"
				type="button"
				aria-label="Chat history"
				aria-expanded={isSidebarOpen.value}
				title="Chat history"
				onClick={toggleSidebar}
			>
				<i class="fa-solid fa-clock-rotate-left" aria-hidden="true" />
			</button>

			<div class="chat-title-group">
				<h2 id="wingman-title" class="chat-title">
					Wingman
				</h2>
				<div class="chat-subtitle">
					{isStreaming.value ? "Responding..." : "Ask about Darshan"}
				</div>
			</div>

			<div class="chat-header-actions">
				<button
					class="chat-icon-button"
					type="button"
					aria-label="New conversation"
					title="New conversation"
					onClick={onNewChat}
				>
					<i class="fa-solid fa-plus" aria-hidden="true" />
				</button>

				{showExpandToggle && (
					<button
						class="chat-icon-button"
						type="button"
						aria-label={expanded ? "Collapse chat" : "Expand chat"}
						title={expanded ? "Collapse" : "Expand"}
						onClick={toggleWidgetExpanded}
					>
						<i
							class={
								expanded
									? "fa-solid fa-down-left-and-up-right-to-center"
									: "fa-solid fa-up-right-and-down-left-from-center"
							}
							aria-hidden="true"
						/>
					</button>
				)}

				<button
					class="chat-icon-button"
					type="button"
					aria-label="Close chat"
					title="Close (Esc)"
					onClick={onClose}
				>
					<i class="fa-solid fa-xmark" aria-hidden="true" />
				</button>
			</div>
		</header>
	);
};
