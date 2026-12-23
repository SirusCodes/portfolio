import type { FunctionalComponent } from "preact";

type SuggestionChipsProps = {
	onSelected: (message: string) => void;
};

export const SuggestionChips: FunctionalComponent<SuggestionChipsProps> = ({
	onSelected
}) => {
	const suggestions: string[] = [
		"Technical expertise (e.g., programming languages, tools)?",
		"Career journey and notable projects?",
		"Give me a summary of kind of blogs he writes"
	];

	return (
		<div class="chat-welcome">
			<div class="chat-welcome-icon" aria-hidden="true">
				<i class="fa-solid fa-paper-plane" />
			</div>
			<h3 class="chat-welcome-title">Hi, I&apos;m Wingman</h3>
			<p class="chat-welcome-text">
				Ask me about Darshan&apos;s experience, projects, talks, or blog
				posts.
			</p>
			<div class="suggestion-chips">
				{suggestions.map((suggestion, index) => (
					<button
						key={index}
						type="button"
						class="suggestion-chip"
						onClick={() => onSelected(suggestion)}
					>
						{suggestion}
					</button>
				))}
			</div>
		</div>
	);
};
