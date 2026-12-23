/**
 * Chat input component with auto-growing textarea and IME-safe Enter submit
 */

import type { FunctionalComponent, RefObject } from "preact";
import { useState, useEffect } from "preact/hooks";
import type { JSX } from "preact";

interface ChatInputProps {
	onSend: (message: string) => void;
	disabled: boolean;
	placeholder: string;
	initialValue?: string;
	inputRef?: RefObject<HTMLTextAreaElement>;
	showHint?: boolean;
}

export const ChatInput: FunctionalComponent<ChatInputProps> = ({
	onSend,
	disabled,
	placeholder,
	initialValue,
	inputRef,
	showHint = true
}) => {
	const [inputValue, setInputValue] = useState("");

	useEffect(() => {
		if (initialValue) {
			setInputValue(initialValue);
		}
	}, [initialValue]);

	const submitMessage = () => {
		const trimmed = inputValue.trim();
		if (trimmed && !disabled) {
			onSend(trimmed);
			setInputValue("");
		}
	};

	const handleSubmit = (event: JSX.TargetedEvent<HTMLFormElement, Event>) => {
		event.preventDefault();
		submitMessage();
	};

	const handleKeyDown = (
		event: JSX.TargetedKeyboardEvent<HTMLTextAreaElement>
	) => {
		if (event.key === "Enter" && !event.shiftKey) {
			event.preventDefault();
			if (event.isComposing || event.keyCode === 229) {
				return;
			}
			submitMessage();
		}
	};

	const canSend = Boolean(inputValue.trim()) && !disabled;

	return (
		<form class="chat-input-bar" onSubmit={handleSubmit} autoComplete="off">
			<div class="chat-input-wrap">
				<label for="wingman-chat-input" class="sr-only">
					Message
				</label>
				<textarea
					ref={inputRef}
					id="wingman-chat-input"
					class="chat-input"
					rows={1}
					placeholder={placeholder}
					value={inputValue}
					onInput={(event) =>
						setInputValue(
							(event.target as HTMLTextAreaElement).value
						)
					}
					onKeyDown={handleKeyDown}
				/>
				<button
					class="chat-send"
					type="submit"
					disabled={!canSend}
					aria-label="Send message"
					title="Send"
				>
					<i class="fa-solid fa-arrow-up" aria-hidden="true" />
				</button>
			</div>
			{showHint && (
				<div class="chat-hint">
					Enter to send · Shift+Enter for newline
				</div>
			)}
		</form>
	);
};
