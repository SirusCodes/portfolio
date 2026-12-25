/**
 * Inline telemetry display component
 */

import type { FunctionalComponent } from "preact";
import type {
	TokenInfo,
	ActionStatus,
	ActivityStep
} from "../../lib/chat/types";

interface TelemetryBlockProps {
	tokens?: TokenInfo;
	isCached?: boolean;
	isStreaming?: boolean;
	status?: ActionStatus;
	steps?: ActivityStep[];
	startedAt?: number;
}

function getStatusText(status?: ActionStatus): string {
	switch (status) {
		case "connecting":
			return "Setting up environment...";
		case "connected":
		case "received_prompt":
			return "Talking to wingman...";
		case "calling_tool":
			return "Using tool...";
		case "generating":
			return "Generating...";
		case "processing":
			return "Processing...";
		default:
			return "Setting up environment...";
	}
}

const StepTimeline: FunctionalComponent<{
	steps: ActivityStep[];
}> = ({ steps }) => {
	return (
		<ul class="telemetry-timeline" aria-label="Activity timeline">
			{steps.map((step) => (
				<li
					key={step.id}
					class={`telemetry-step step-${step.action}`}
				>
					<div class="step-body">
						<span class="step-label">{step.label}</span>
						{step.reason && (
							<div class="step-reason">{step.reason}</div>
						)}
					</div>
				</li>
			))}
		</ul>
	);
};

interface ActivityMenuProps {
	steps?: ActivityStep[];
	startedAt?: number;
	isStreaming?: boolean;
	hasContent?: boolean;
	status?: ActionStatus;
}

export const ActivityMenu: FunctionalComponent<ActivityMenuProps> = ({
	steps = [],
	isStreaming = false,
	hasContent = false,
	status
}) => {
	const showExpandedLive = isStreaming && !hasContent;

	if (showExpandedLive) {
		const activeStep = steps.length > 0 ? steps[steps.length - 1] : null;
		const statusLabel = activeStep?.label ?? getStatusText(status);

		return (
			<div class="chat-telemetry streaming" aria-live="polite">
				<div class="telemetry-status">
					<span class="status-pulse" aria-hidden="true"></span>
					<span class="status-text">{statusLabel}</span>
				</div>
				{activeStep?.reason && (
					<div class="telemetry-status-reason">
						{activeStep.reason}
					</div>
				)}
			</div>
		);
	}

	if (steps.length === 0) {
		return null;
	}

	const toolCallSteps = steps.filter((s) => s.action === "calling_tool");
	const summaryLabel =
		toolCallSteps.length > 0
			? `Used ${toolCallSteps.length} ${toolCallSteps.length === 1 ? "tool" : "tools"}`
			: "Activity";

	return (
		<details class="telemetry-details">
			<summary class="telemetry-details-toggle">
				<i
					class="fa-solid fa-chevron-right telemetry-chevron"
					aria-hidden="true"
				/>
				<span>{summaryLabel}</span>
			</summary>
			<StepTimeline steps={steps} />
		</details>
	);
};

export const TelemetryBlock: FunctionalComponent<TelemetryBlockProps> = ({
	tokens,
	isCached = false,
	isStreaming = false,
	steps = []
}) => {
	if (isStreaming) {
		return null;
	}

	const toolCallSteps = steps.filter((s) => s.action === "calling_tool");
	const toolNames = Array.from(
		new Set(toolCallSteps.map((s) => s.toolName).filter(Boolean))
	) as string[];
	const inputTokens = tokens?.input_tokens ?? 0;
	const outputTokens = tokens?.output_tokens ?? 0;
	const cachedInputTokens = tokens?.cached_input_tokens ?? 0;
	const hasTokens = tokens && (inputTokens > 0 || outputTokens > 0);
	const cacheHitPct =
		inputTokens > 0 && cachedInputTokens > 0
			? Math.round((cachedInputTokens / inputTokens) * 100)
			: 0;
	const cachedTooltip =
		cachedInputTokens > 0
			? `${cachedInputTokens.toLocaleString()} of ${inputTokens.toLocaleString()} input tokens served from prompt cache (${cacheHitPct}%)`
			: undefined;

	if (!isCached && toolNames.length === 0 && !hasTokens) {
		return null;
	}

	return (
		<div class="chat-telemetry">
			<div class="telemetry-summary">
				{isCached && (
					<span class="telemetry-badge cache-hit">
						<i class="fa-solid fa-bolt" aria-hidden="true" /> Cached
					</span>
				)}

				{toolNames.length > 0 && (
					<span class="telemetry-badge tool-used">
						<i class="fa-solid fa-wrench" aria-hidden="true" />{" "}
						{toolNames.join(", ")}
					</span>
				)}

				{hasTokens && (
					<span class="token-count" title={cachedTooltip}>
						{inputTokens.toLocaleString()} in
						{cachedInputTokens > 0 && (
							<span class="token-cached">
								{" "}
								({cachedInputTokens.toLocaleString()} cached)
							</span>
						)}{" "}
						· {outputTokens.toLocaleString()} out
					</span>
				)}
			</div>
		</div>
	);
};
