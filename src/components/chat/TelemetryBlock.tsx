/**
 * Inline telemetry display component
 */

import type { FunctionalComponent } from "preact";
import type { TokenInfo, ActionStatus } from "../../lib/chat/types";

interface TelemetryBlockProps {
	tokens?: TokenInfo;
	isCached?: boolean;
	toolName?: string | null;
	isStreaming?: boolean;
	status?: ActionStatus;
}

export const TelemetryBlock: FunctionalComponent<TelemetryBlockProps> = ({
	tokens,
	isCached = false,
	toolName,
	isStreaming = false,
	status
}) => {
	if (isStreaming) {
		const getStatusText = (): string => {
			switch (status) {
				case "received_prompt":
					return "Thinking...";
				case "calling_tool":
					return toolName ? `Using ${toolName}` : "Using tool...";
				case "generating":
					return "Generating...";
				case "processing":
					return "Processing...";
				default:
					return "Thinking...";
			}
		};

		return (
			<div class="chat-telemetry streaming" aria-live="polite">
				<div class="telemetry-status">
					<span class="status-pulse" aria-hidden="true"></span>
					<span class="status-text">{getStatusText()}</span>
				</div>
			</div>
		);
	}

	if (!tokens && !isCached && !toolName) {
		return null;
	}

	const inputTokens = tokens?.input_tokens ?? 0;
	const outputTokens = tokens?.output_tokens ?? 0;

	return (
		<div class="chat-telemetry">
			{isCached && (
				<span class="telemetry-badge cache-hit">
					<i class="fa-solid fa-bolt" aria-hidden="true" /> Cached
				</span>
			)}

			{toolName && (
				<span class="telemetry-badge tool-used">
					<i class="fa-solid fa-wrench" aria-hidden="true" />{" "}
					{toolName}
				</span>
			)}

			{tokens && (inputTokens > 0 || outputTokens > 0) && (
				<span class="token-count">
					{inputTokens.toLocaleString()} in ·{" "}
					{outputTokens.toLocaleString()} out
				</span>
			)}
		</div>
	);
};
