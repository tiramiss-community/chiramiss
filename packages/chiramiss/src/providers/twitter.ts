// Derived from misskey-dev/summaly#105 (MIT)
import { Parser } from 'htmlparser2';
import { fetchSubresource } from '@/context.js';
import { clip } from '@/extract/text.js';
import { MAX_DEPTH } from '@/html/head.js';
import type { Provider } from './provider.js';

const HOSTNAMES = new Set([
	'x.com',
	'www.x.com',
	'mobile.x.com',
	'twitter.com',
	'www.twitter.com',
	'mobile.twitter.com',
]);

/**
 * `/{screen_name}/status/{id}`, `/i/status/{id}` and `/i/web/status/{id}`, also with `statuses` and with anything
 * after the ID (`/photo/1` and the like).
 */
const STATUS_PATH = /^\/(?:i\/web|\w+)\/status(?:es)?\/(\d+)(?:\/|$)/;

const OEMBED_ENDPOINT = 'https://publish.x.com/oembed';

type OEmbedResponse = {
	author_name?: unknown;
	author_url?: unknown;
	html?: unknown;
	provider_name?: unknown;
};

function isTwitterUrl(url: URL): boolean {
	return url.protocol === 'https:' && HOSTNAMES.has(url.hostname);
}

function parseStatusId(url: URL): string | null {
	return isTwitterUrl(url) ? STATUS_PATH.exec(url.pathname)?.[1] ?? null : null;
}

function screenName(authorUrl: unknown): string | null {
	if (typeof authorUrl !== 'string') {
		return null;
	}

	const url = URL.parse(authorUrl);

	return url && isTwitterUrl(url) ? /^\/(\w+)\/?$/.exec(url.pathname)?.[1] ?? null : null;
}

/** Only the first paragraph inside the blockquote holds the post. The author and date follow it. */
function postText(html: string): string {
	let depth = 0;
	let quoteDepth = 0;
	let paragraphDepth = 0;
	let ignoredDepth = 0;
	let text = '';

	const parser = new Parser({
		onopentag(name) {
			depth++;
			if (depth > MAX_DEPTH) {
				parser.pause();

				return;
			}
			if (ignoredDepth) {
				return;
			}
			if (name === 'script' || name === 'style' || name === 'noscript') {
				ignoredDepth = depth;
			} else if (name === 'blockquote' && !quoteDepth) {
				quoteDepth = depth;
			} else if (name === 'p' && quoteDepth && !paragraphDepth) {
				paragraphDepth = depth;
			} else if (name === 'br' && paragraphDepth) {
				text += '\n';
			}
		},
		ontext(value) {
			if (paragraphDepth && !ignoredDepth) {
				text += value;
			}
		},
		onclosetag() {
			if (depth === paragraphDepth || depth === quoteDepth) {
				parser.pause();
			}
			if (depth === ignoredDepth) {
				ignoredDepth = 0;
			}
			depth--;
		},
	});

	parser.write(html.replace(/\r\n?/g, '\n'));
	parser.end();

	return text.trim();
}

/** X no longer reliably serves post metadata in the page. Its oEmbed response has the text and author. */
export const twitter: Provider = {
	name: 'twitter',
	test: url => parseStatusId(url) !== null,

	async summarize(ctx, url) {
		const id = parseStatusId(url);

		if (id === null) {
			throw new Error('not an X post URL');
		}
		const endpoint = new URL(OEMBED_ENDPOINT);

		// Only send the ID. The original query and path suffix may contain tracking information.
		endpoint.searchParams.set('url', `https://x.com/i/status/${id}`);
		endpoint.searchParams.set('omit_script', 'true');
		endpoint.searchParams.set('dnt', 'true');

		const res = await fetchSubresource(ctx, endpoint.href, 'GET');
		let body: OEmbedResponse | null;

		try {
			body = JSON.parse(res.body.toString('utf-8')) as OEmbedResponse | null;
		} catch {
			throw new Error('fetch failed');
		}
		if (typeof body?.html !== 'string') {
			throw new Error('fetch failed');
		}

		const authorName = typeof body.author_name === 'string' && body.author_name.trim() !== '' ? body.author_name.trim() : null;
		const screen = screenName(body.author_url);
		const title =
			authorName && screen ? `${authorName} (@${screen})` :
			authorName ?? (screen ? `@${screen}` : null);
		const text = postText(body.html);

		return {
			title,
			icon: 'https://abs.twimg.com/favicons/twitter.3.ico',
			description: text ? clip(text, 300) : null,
			thumbnail: null,
			thumbnailStyle: null,
			player: {
				url: null,
				width: null,
				height: null,
				allow: [],
			},
			sitename: typeof body.provider_name === 'string' && body.provider_name !== '' ? body.provider_name : 'X',
			activityPub: null,
			fediverseCreator: null,
		};
	},
};
