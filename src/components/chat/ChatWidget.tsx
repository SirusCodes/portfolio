/**
 * Floating Wingman chatbot widget using a non-modal top-layer <dialog popover="manual">
 */

import type { FunctionalComponent } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Sidebar } from "./Sidebar";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";
import { ChatHeader } from "./ChatHeader";
import { SuggestionChips } from "./SuggestionChips";
import {
	currentConversation,
	isStreaming,
	isSidebarOpen,
	isWidgetOpen,
	isWidgetExpanded,
	toggleSidebar,
	initializeWidgetState,
	setWidgetOpen,
	newConversation
} from "../../lib/chat/store";
import {
	useMobile,
	useInitialPrompt,
	useChatInit,
	useChatStreaming
} from "../../lib/chat/hooks";
import {
	$isChatOpen,
	closeChat,
	type ChatOpenDetail
} from "../../store/uiStore";

interface ChatWidgetProps {
	apiUrl: string;
}

let supportsDisplayTransition: boolean | undefined;
function canTransitionDisplay(): boolean {
	if (supportsDisplayTransition !== undefined)
		return supportsDisplayTransition;
	if (
		typeof window === "undefined" ||
		!window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
		!document.body
	) {
		return false;
	}
	const probe = document.createElement("div");
	probe.style.cssText =
		"transition: display 1s allow-discrete !important; display: block;";
	document.body.appendChild(probe);
	void getComputedStyle(probe).display;
	probe.style.display = "none";
	supportsDisplayTransition = getComputedStyle(probe).display === "block";
	probe.remove();
	return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
	return (
		typeof window !== "undefined" &&
		Boolean(window.CSS?.supports?.("overlay", "auto")) &&
		canTransitionDisplay()
	);
}

export const ChatWidget: FunctionalComponent<ChatWidgetProps> = ({
	apiUrl
}) => {
	const [promptToFill, setPromptToFill] = useState<string | undefined>(
		undefined
	);

	// Initialize chat store & widget session state
	useChatInit();
	useInitialPrompt(promptToFill);

	// Mobile detection
	const isMobile = useMobile(640);
	const isNarrowDesktop = useMobile(900);

	// Chat streaming
	const { handleSendMessage } = useChatStreaming(apiUrl);

	const dialogRef = useRef<HTMLDialogElement | null>(null);
	const fabRef = useRef<HTMLButtonElement | null>(null);
	const inputRef = useRef<HTMLTextAreaElement | null>(null);
	const logRef = useRef<HTMLDivElement | null>(null);
	const hasHistoryEntryRef = useRef(false);
	const ignoreNextPopRef = useRef(false);

	const conversation = currentConversation.value;
	const open = isWidgetOpen.value;
	const expanded = isWidgetExpanded.value && !isNarrowDesktop;

	const openDialog = (focusInput = true) => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		dialog.removeAttribute("data-closing");
		if (!dialog.matches(":popover-open")) {
			dialog.showPopover?.();
		}
		if (window.innerWidth <= 640 && !hasHistoryEntryRef.current) {
			window.history.pushState({ wingmanChat: true }, "");
			hasHistoryEntryRef.current = true;
		}
		if (focusInput) {
			requestAnimationFrame(() => {
				inputRef.current?.focus({ preventScroll: true });
			});
		}
	};

	const closeDialog = async (returnFocus = false) => {
		const dialog = dialogRef.current;
		if (dialog && dialog.matches(":popover-open")) {
			if (!supportsTopLayerExit()) {
				dialog.setAttribute("data-closing", "");
				const animations =
					dialog.getAnimations?.({ subtree: true }) ?? [];
				if (animations.length > 0) {
					await Promise.race([
						Promise.allSettled(animations.map((a) => a.finished)),
						new Promise((r) => setTimeout(r, 350))
					]);
				}
				if (!dialog.hasAttribute("data-closing")) return;
				dialog.removeAttribute("data-closing");
			}
			dialog.hidePopover?.();
		}
		if (returnFocus) {
			fabRef.current?.focus({ preventScroll: true });
		}
	};

	// Initialize widget state and query params on mount
	useEffect(() => {
		initializeWidgetState();

		const params = new URLSearchParams(window.location.search);
		const urlChat = params.get("chat");
		const urlPrompt = params.get("prompt");

		if (urlPrompt) {
			setPromptToFill(urlPrompt);
			if (!currentConversation.value) {
				newConversation();
			}
		}

		if (urlChat === "open" || urlPrompt) {
			setWidgetOpen(true);
			$isChatOpen.set(true);

			params.delete("chat");
			params.delete("prompt");
			const nextSearch = params.toString();
			const nextUrl =
				window.location.pathname +
				(nextSearch ? `?${nextSearch}` : "") +
				window.location.hash;
			window.history.replaceState({}, "", nextUrl);
		} else if (isWidgetOpen.value) {
			$isChatOpen.set(true);
		}
	}, []);

	// Sync dialog open/close with Preact signal
	useEffect(() => {
		if (open) {
			openDialog(false);
		} else {
			closeDialog(false);
		}
	}, [open]);

	// Keep open popover in the top layer after Astro View Transitions DOM swaps
	useEffect(() => {
		const handleAfterSwap = () => {
			const dialog = dialogRef.current;
			if (
				isWidgetOpen.value &&
				dialog &&
				!dialog.matches(":popover-open")
			) {
				dialog.showPopover?.();
			}
		};

		document.addEventListener("astro:after-swap", handleAfterSwap);
		return () =>
			document.removeEventListener("astro:after-swap", handleAfterSwap);
	}, []);

	// Listen to Astro island openChat() calls via CustomEvent
	useEffect(() => {
		const handleOpenEvent = (event: Event) => {
			const detail = (event as CustomEvent<ChatOpenDetail>).detail;
			if (detail?.prompt) {
				setPromptToFill(detail.prompt);
			}
			setWidgetOpen(true);
			openDialog(true);
		};

		window.addEventListener("wingman:open", handleOpenEvent);
		return () =>
			window.removeEventListener("wingman:open", handleOpenEvent);
	}, []);

	// Close on Escape (history drawer first, then widget)
	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || !isWidgetOpen.value) return;

			if (isSidebarOpen.value) {
				event.preventDefault();
				toggleSidebar();
				return;
			}

			event.preventDefault();
			handleClose();
		};

		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, []);

	// Close on browser/OS Back button when chat covers the viewport on mobile
	useEffect(() => {
		const handlePopState = () => {
			if (ignoreNextPopRef.current) {
				ignoreNextPopRef.current = false;
				return;
			}
			if (isWidgetOpen.value) {
				hasHistoryEntryRef.current = false;
				handleClose(true);
			}
		};

		window.addEventListener("popstate", handlePopState);
		return () => window.removeEventListener("popstate", handlePopState);
	}, []);

	// Auto-scroll to bottom when messages update
	useEffect(() => {
		const el = logRef.current;
		if (!el) return;
		el.scrollTop = el.scrollHeight;
	}, [conversation?.messages, open]);

	const handleToggleFab = () => {
		if (isWidgetOpen.value) {
			handleClose();
		} else {
			setWidgetOpen(true);
			$isChatOpen.set(true);
			openDialog(true);
		}
	};

	const handleClose = (fromPopState = false) => {
		if (isSidebarOpen.value) {
			toggleSidebar();
		}
		if (!fromPopState && hasHistoryEntryRef.current) {
			hasHistoryEntryRef.current = false;
			ignoreNextPopRef.current = true;
			window.history.back();
		}
		setWidgetOpen(false);
		closeChat();
		closeDialog(true);
	};

	const handleNewChat = () => {
		newConversation();
		requestAnimationFrame(() => {
			inputRef.current?.focus({ preventScroll: true });
		});
	};

	return (
		<div class="chat-widget-root">
			<button
				ref={fabRef}
				type="button"
				class={`chat-fab ${open ? "is-open" : ""}`}
				aria-label={open ? "Close Wingman chat" : "Open Wingman chat"}
				aria-expanded={open}
				aria-controls="wingman-dialog"
				onClick={handleToggleFab}
			>
				<span class="chat-fab-icon" aria-hidden="true">
					<i
						class={
							open
								? "fa-solid fa-xmark"
								: "fa-solid fa-paper-plane"
						}
					/>
					{!open && isStreaming.value && (
						<span class="chat-fab-pulse" aria-hidden="true" />
					)}
				</span>
				<span class="chat-fab-label">
					{open ? "Close" : "Ask Wingman"}
				</span>
			</button>

			<dialog
				ref={dialogRef}
				id="wingman-dialog"
				class="chat-dialog"
				aria-labelledby="wingman-title"
				data-expanded={expanded ? "true" : "false"}
				{...({ popover: "manual" } as Record<string, string>)}
			>
				<div class="chat-panel">
					<ChatHeader
						onClose={handleClose}
						onNewChat={handleNewChat}
						showExpandToggle={!isNarrowDesktop}
						expanded={expanded}
					/>

					<div class="chat-log" ref={logRef}>
						{conversation && conversation.messages.length > 0 ? (
							<MessageList messages={conversation.messages} />
						) : (
							<SuggestionChips onSelected={handleSendMessage} />
						)}
					</div>

					<ChatInput
						inputRef={inputRef}
						onSend={handleSendMessage}
						disabled={isStreaming.value}
						placeholder={
							isStreaming.value
								? "Waiting for response..."
								: "Ask me anything..."
						}
						initialValue={promptToFill}
						showHint={!isMobile}
					/>

					<Sidebar />

					<div
						class={`chat-sidebar-overlay ${isSidebarOpen.value ? "open" : ""}`}
						onClick={toggleSidebar}
						aria-hidden="true"
					/>
				</div>
			</dialog>
		</div>
	);
};
