import type { FunctionalComponent } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { downloadBlob } from "../../lib/resume/latexEngine";

interface LatexModalProps {
	latexCode: string;
	isOpen: boolean;
	onClose: () => void;
	onDownloadPdf: () => void;
	isCompilingPdf: boolean;
	compileError?: string | null;
}

export const LatexModal: FunctionalComponent<LatexModalProps> = ({
	latexCode,
	isOpen,
	onClose,
	onDownloadPdf,
	isCompilingPdf,
	compileError
}) => {
	const [copied, setCopied] = useState(false);
	const dialogRef = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;

		if (isOpen) {
			if (!dialog.open) {
				dialog.showModal();
			}
		} else if (dialog.open) {
			dialog.close();
		}
	}, [isOpen]);

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;

		const handleClose = () => {
			onClose();
		};
		dialog.addEventListener("close", handleClose);

		if ("closedBy" in HTMLDialogElement.prototype) {
			return () => {
				dialog.removeEventListener("close", handleClose);
			};
		}

		// Light-dismiss fallback for browsers without <dialog closedby="any">
		const isOutside = (e: PointerEvent) => {
			const r = dialog.getBoundingClientRect();
			return (
				e.clientX < r.left ||
				e.clientX > r.right ||
				e.clientY < r.top ||
				e.clientY > r.bottom
			);
		};

		let pressedOutside = false;
		const handlePointerDown = (e: PointerEvent) => {
			pressedOutside = isOutside(e);
		};
		const handlePointerUp = (e: PointerEvent) => {
			if (pressedOutside && isOutside(e)) {
				dialog.close();
			}
			pressedOutside = false;
		};

		dialog.addEventListener("pointerdown", handlePointerDown);
		dialog.addEventListener("pointerup", handlePointerUp);

		return () => {
			dialog.removeEventListener("close", handleClose);
			dialog.removeEventListener("pointerdown", handlePointerDown);
			dialog.removeEventListener("pointerup", handlePointerUp);
		};
	}, [onClose]);

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(latexCode);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch (err) {
			console.error("Failed to copy LaTeX code", err);
		}
	};

	const handleDownloadTex = () => {
		downloadBlob(latexCode, "resume.tex", "text/x-tex");
	};

	return (
		<dialog
			ref={dialogRef}
			class="rb-modal"
			aria-labelledby="rb-latex-modal-title"
			{...({ closedby: "any" } as Record<string, string>)}
		>
			<div class="rb-modal-header">
				<h2 id="rb-latex-modal-title">
					<i class="fas fa-file-code" style={{ color: "#88d3ff" }} />
					Generated LaTeX Source
				</h2>
				<button
					type="button"
					class="rb-btn-icon"
					onClick={() => dialogRef.current?.close()}
					title="Close modal"
					aria-label="Close modal"
				>
					<i class="fas fa-times" />
				</button>
			</div>

			<div class="rb-modal-body">
				{compileError && (
					<div
						style={{
							marginBottom: "16px",
							padding: "12px 16px",
							background: "rgba(255, 80, 80, 0.12)",
							border: "1px solid rgba(255, 80, 80, 0.35)",
							borderRadius: "8px",
							color: "#ff9999",
							fontSize: "0.85rem",
							display: "flex",
							alignItems: "center",
							gap: "10px"
						}}
					>
						<i class="fas fa-exclamation-triangle" />
						<div>
							<strong>PDF Compilation Note:</strong>{" "}
							{compileError}
						</div>
					</div>
				)}

				<pre class="rb-code-preview">
					<code>{latexCode}</code>
				</pre>
			</div>

			<div class="rb-modal-footer">
				<button
					type="button"
					class="rb-btn rb-btn-secondary"
					onClick={handleCopy}
				>
					<i class={copied ? "fas fa-check" : "far fa-copy"} />
					{copied ? "Copied to Clipboard!" : "Copy LaTeX"}
				</button>

				<button
					type="button"
					class="rb-btn rb-btn-secondary"
					onClick={handleDownloadTex}
				>
					<i class="fas fa-file-download" />
					Download .tex
				</button>

				<button
					type="button"
					class="rb-btn rb-btn-primary"
					disabled={isCompilingPdf}
					onClick={onDownloadPdf}
				>
					{isCompilingPdf ? (
						<>
							<div class="rb-spinner" /> Compiling PDF...
						</>
					) : (
						<>
							<i class="fas fa-download" /> Download PDF
						</>
					)}
				</button>
			</div>
		</dialog>
	);
};
