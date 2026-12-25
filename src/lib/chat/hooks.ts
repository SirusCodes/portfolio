/**
 * Custom hooks for chat functionality
 */

import { useEffect, useRef, useState } from "preact/hooks";
import {
	currentConversation,
	isStreaming,
	currentAction,
	addUserMessage,
	addAssistantMessage,
	appendToLastMessage,
	appendStepToLastMessage,
	updateLastMessageMetadata,
	newConversation,
	initializeChatStore
} from "./store";
import { streamChat } from "./api";
import type { StreamEvent } from "./types";

const CONNECTING_MIN_DISPLAY_MS = 1000;

/**
 * Hook for detecting mobile viewport
 * @param breakpoint - Width breakpoint for mobile detection (default: 900)
 */
export function useMobile(breakpoint: number = 900) {
	const [isMobile, setIsMobile] = useState(false);

	useEffect(() => {
		const checkMobile = () => {
			setIsMobile(window.innerWidth <= breakpoint);
		};

		checkMobile();
		window.addEventListener("resize", checkMobile);

		return () => window.removeEventListener("resize", checkMobile);
	}, [breakpoint]);

	return isMobile;
}

/**
 * Hook for handling initial prompt from URL or props
 * @param initialPrompt - The initial prompt to process
 */
export function useInitialPrompt(initialPrompt?: string) {
	const initialPromptSentRef = useRef(false);

	useEffect(() => {
		if (initialPrompt && !initialPromptSentRef.current) {
			// Ensure a new conversation exists for the initial prompt
			if (!currentConversation.value) {
				newConversation();
			}
			initialPromptSentRef.current = true;
		}
	}, [initialPrompt]);
}

/**
 * Hook for initializing chat store
 */
export function useChatInit() {
	useEffect(() => {
		initializeChatStore();
	}, []);
}

/**
 * Hook for handling chat streaming functionality
 * @param apiUrl - The API URL for streaming
 */
export function useChatStreaming(apiUrl: string) {
	const abortControllerRef = useRef<AbortController | null>(null);
	const connectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const connectingStartedAtRef = useRef<number>(0);
	const hasAdvancedBeyondConnectRef = useRef<boolean>(false);
	const hasCompletedRef = useRef<boolean>(false);

	const clearConnectTimer = () => {
		if (connectTimerRef.current !== null) {
			clearTimeout(connectTimerRef.current);
			connectTimerRef.current = null;
		}
	};

	const transitionToConnected = () => {
		if (hasAdvancedBeyondConnectRef.current || hasCompletedRef.current) {
			return;
		}
		currentAction.value = "connected";
		updateLastMessageMetadata({ status: "connected" });
		appendStepToLastMessage({
			action: "connected",
			label: "Talking to wingman...",
			reason: "Connection established"
		});
	};

	const handleConnect = () => {
		const elapsed = Date.now() - connectingStartedAtRef.current;
		const remaining = Math.max(0, CONNECTING_MIN_DISPLAY_MS - elapsed);

		clearConnectTimer();
		if (remaining === 0) {
			transitionToConnected();
		} else {
			connectTimerRef.current = setTimeout(() => {
				connectTimerRef.current = null;
				transitionToConnected();
			}, remaining);
		}
	};

	const markComplete = (reason?: string) => {
		if (hasCompletedRef.current) return;
		hasCompletedRef.current = true;
		hasAdvancedBeyondConnectRef.current = true;
		clearConnectTimer();
		currentAction.value = "complete";
		updateLastMessageMetadata({ status: "complete" });
		appendStepToLastMessage({
			action: "complete",
			label: "Done",
			reason: reason || "Response complete"
		});
		isStreaming.value = false;
	};

	const handleStreamEvent = (event: StreamEvent) => {
		if (event.type === "AIMessage" && event.content) {
			appendToLastMessage(event.content);
		}

		if (event.tokens) {
			updateLastMessageMetadata({
				tokens: event.tokens,
				is_cached: event.is_cached
			});
		}

		if (event.type === "complete") {
			markComplete(
				event.is_cached
					? "Served from cache"
					: "Finished generating response"
			);
			return;
		}

		if (event.type === "error") {
			hasAdvancedBeyondConnectRef.current = true;
			hasCompletedRef.current = true;
			clearConnectTimer();
			currentAction.value = "error";
			updateLastMessageMetadata({ status: "error" });
			appendStepToLastMessage({
				action: "error",
				label: "Error",
				reason: event.content || "Something went wrong"
			});
			if (event.content) {
				appendToLastMessage(`\n\n[Error: ${event.content}]`);
			}
			isStreaming.value = false;
			return;
		}

		if (event.action === "received_prompt") {
			// Keep "Setting up environment..." / "Talking to wingman..." visible
			return;
		}

		if (event.action === "calling_tool") {
			hasAdvancedBeyondConnectRef.current = true;
			clearConnectTimer();
			currentAction.value = "calling_tool";
			updateLastMessageMetadata({ status: "calling_tool" });

			for (const tc of event.tool_calls ?? []) {
				appendStepToLastMessage({
					action: "calling_tool",
					label: `Calling ${tc.name}`,
					reason: tc.reason || undefined,
					toolName: tc.name
				});
			}
			return;
		}

		if (event.action === "processing") {
			hasAdvancedBeyondConnectRef.current = true;
			clearConnectTimer();
			currentAction.value = "processing";
			updateLastMessageMetadata({ status: "processing" });

			const toolName = event.tool_calls?.[0]?.name ?? null;
			appendStepToLastMessage({
				action: "processing",
				label: toolName
					? `Processed ${toolName}`
					: "Processing results",
				reason: event.reason || undefined,
				toolName
			});
			return;
		}

		if (event.action === "generating") {
			const wasGenerating = currentAction.value === "generating";
			hasAdvancedBeyondConnectRef.current = true;
			clearConnectTimer();
			currentAction.value = "generating";
			if (!wasGenerating) {
				updateLastMessageMetadata({ status: "generating" });
				appendStepToLastMessage({
					action: "generating",
					label: "Generating response...",
					reason: event.reason || undefined
				});
			}
		}
	};

	const handleSendMessage = async (message: string) => {
		if (isStreaming.value) return;

		window.umami?.track(`chat_message_${message.substring(0, 30)}`);

		clearConnectTimer();
		const now = Date.now();
		connectingStartedAtRef.current = now;
		hasAdvancedBeyondConnectRef.current = false;
		hasCompletedRef.current = false;

		// Add user message
		addUserMessage(message);

		// Add assistant message with initial startup step
		addAssistantMessage({
			started_at: now,
			status: "connecting",
			steps: [
				{
					id: `${now}-connecting`,
					action: "connecting",
					label: "Setting up environment...",
					reason: "Waking up the backend server",
					timestamp: now
				}
			]
		});

		// Get current thread ID
		const threadId = currentConversation.value?.id;
		if (!threadId) {
			console.error("No thread ID available");
			return;
		}

		// Start streaming
		isStreaming.value = true;
		currentAction.value = "connecting";

		try {
			abortControllerRef.current = await streamChat(
				apiUrl,
				{ thread_id: threadId, prompt: message },
				{
					onConnect: handleConnect,
					onEvent: (event: StreamEvent) => {
						handleStreamEvent(event);
					},
					onError: (error: Error) => {
						console.error("Stream error:", error);
						hasAdvancedBeyondConnectRef.current = true;
						hasCompletedRef.current = true;
						clearConnectTimer();
						appendToLastMessage(`\n\n[Error: ${error.message}]`);
						appendStepToLastMessage({
							action: "error",
							label: "Error",
							reason: error.message
						});
						currentAction.value = "error";
						updateLastMessageMetadata({ status: "error" });
						isStreaming.value = false;
					},
					onComplete: () => {
						markComplete("Response complete");
						abortControllerRef.current = null;
					}
				}
			);
		} catch (error) {
			console.error("Failed to start stream:", error);
			hasAdvancedBeyondConnectRef.current = true;
			hasCompletedRef.current = true;
			clearConnectTimer();
			appendToLastMessage(`\n\n[Error: Failed to send message]`);
			appendStepToLastMessage({
				action: "error",
				label: "Error",
				reason: "Failed to send message"
			});
			currentAction.value = "error";
			updateLastMessageMetadata({ status: "error" });
			isStreaming.value = false;
		}
	};

	// Cleanup on unmount
	useEffect(() => {
		return () => {
			clearConnectTimer();
			if (abortControllerRef.current) {
				abortControllerRef.current.abort();
			}
		};
	}, []);

	return { handleSendMessage };
}
