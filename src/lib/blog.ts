import { getCollection, type CollectionEntry } from "astro:content";

export type BlogPost = CollectionEntry<"blog">;

/**
 * Normalizes a tag or series name into a URL-safe slug.
 */
export function slugifyTerm(term: string): string {
	return term
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
}

/**
 * Extracts the post category ("tech" | "diary") from its collection id.
 */
export function getPostCategory(post: BlogPost): string {
	return post.id.split("/")[0] || "posts";
}

/**
 * Extracts the leaf post URL slug (e.g. "wingman") from its collection id.
 */
export function getPostSlug(post: BlogPost): string {
	const clean = post.id.replace(/\/index\.mdx?$/, "").replace(/\/index$/, "");
	const parts = clean.split("/");
	return parts[parts.length - 1] || clean;
}

/**
 * Returns the canonical path for a blog post under /blog/.
 */
export function getPostUrl(post: BlogPost): string {
	return `/blog/${getPostSlug(post)}/`;
}

/**
 * Computes word count and estimated reading time in minutes from raw markdown.
 */
export function getReadingStats(body: string | undefined): {
	wordCount: number;
	readingTimeMinutes: number;
} {
	if (!body) return { wordCount: 0, readingTimeMinutes: 1 };
	const plain = body
		.replace(/```[\s\S]*?```/g, " ")
		.replace(/`[^`]*`/g, " ")
		.replace(/<[^>]+>/g, " ")
		.replace(/[#*_>\[\]()!-]/g, " ");
	const words = plain.trim().split(/\s+/).filter(Boolean);
	const wordCount = words.length;
	const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));
	return { wordCount, readingTimeMinutes };
}

/**
 * Formats a Date in "January 2, 2006" style matching the original Hugo blog.
 */
export function formatBlogDate(date: Date): string {
	return date.toLocaleDateString("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric"
	});
}

/**
 * Fetches all non-draft blog posts sorted newest-first.
 */
export async function getPublishedPosts(): Promise<BlogPost[]> {
	const posts = await getCollection("blog", ({ data }) => !data.draft);
	return posts.sort(
		(a, b) => b.data.date.getTime() - a.data.date.getTime()
	);
}

/**
 * Groups posts by a taxonomy field ("tags" or "series") with counts.
 */
export function collectTaxonomy(
	posts: BlogPost[],
	field: "tags" | "series"
): Array<{ name: string; slug: string; posts: BlogPost[] }> {
	const map = new Map<
		string,
		{ name: string; slug: string; posts: BlogPost[] }
	>();
	for (const post of posts) {
		for (const raw of post.data[field] ?? []) {
			const slug = slugifyTerm(raw);
			if (!slug) continue;
			const existing = map.get(slug);
			if (existing) {
				existing.posts.push(post);
			} else {
				map.set(slug, { name: raw, slug, posts: [post] });
			}
		}
	}
	return Array.from(map.values()).sort(
		(a, b) => b.posts.length - a.posts.length || a.name.localeCompare(b.name)
	);
}
