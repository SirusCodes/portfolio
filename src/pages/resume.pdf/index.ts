import type { APIRoute } from "astro";
import { buildResume } from "../resume.tex";
import { compileLatexToPdf } from "../../lib/resume/latexEngine";

export const GET: APIRoute = async () => {
	const resumeTex = await buildResume();
	const resumePdf = await compileLatexToPdf(resumeTex);
	return new Response(await resumePdf.arrayBuffer(), {
		headers: { "Content-Type": "application/pdf" }
	});
};
