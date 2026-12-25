/**
 * Message card component for rendering individual chat messages
 */

import type { FunctionalComponent } from "preact";
import { useMemo } from "preact/hooks";
import type { Message } from "../../lib/chat/types";
import { ActivityMenu, TelemetryBlock } from "./TelemetryBlock";
import { isStreaming, currentAction } from "../../lib/chat/store";
import { marked } from "marked";
import DOMPurify from "dompurify";

interface MessageCardProps {
	message: Message;
	isLastMessage?: boolean;
}

export const MessageCard: FunctionalComponent<MessageCardProps> = ({
	message,
	isLastMessage = false
}) => {
	const getRole = () => {
		const type = message.type as string;
		if (type === "user" || type === "HumanMessage") {
			return "user";
		}
		return "assistant";
	};

	const role = getRole();
	const showStreamingStatus =
		isLastMessage && role === "assistant" && isStreaming.value;
	const isWaitingForFirstToken =
		showStreamingStatus && !message.content?.trim();

	const renderedContent = useMemo(() => {
		if (isWaitingForFirstToken) return "";
		const content = message.content || "...";
		if (content === "...") return content;

		try {
			const rawHtml = marked.parse(content) as string;
			return DOMPurify.sanitize(rawHtml, {
				ADD_ATTR: ["target", "rel"]
			});
		} catch (error) {
			console.error("Failed to parse markdown:", error);
			return content;
		}
	}, [message.content, isWaitingForFirstToken]);

	return (
		<div class={`chat-message ${role}`} data-message-id={message.id}>
			<div class="chat-message-role">
				{role === "user" ? "you" : "wingman"}
			</div>
			{role === "assistant" && (
				<ActivityMenu
					steps={message.steps}
					startedAt={message.started_at}
					isStreaming={showStreamingStatus}
					hasContent={Boolean(message.content?.trim())}
					status={
						showStreamingStatus
							? currentAction.value
							: message.status
					}
				/>
			)}
			{isWaitingForFirstToken ? null : typeof renderedContent ===
					"string" && renderedContent.startsWith("<") ? (
				<div
					class="chat-message-content markdown-body"
					dangerouslySetInnerHTML={{ __html: renderedContent }}
				/>
			) : (
				<div class="chat-message-content">{renderedContent}</div>
			)}
			{role === "assistant" && (
				<TelemetryBlock
					tokens={message.tokens}
					isCached={message.is_cached}
					isStreaming={showStreamingStatus}
					status={
						showStreamingStatus
							? currentAction.value
							: message.status
					}
					steps={message.steps}
					startedAt={message.started_at}
				/>
			)}
		</div>
	);
};
