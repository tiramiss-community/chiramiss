import { Parser } from 'htmlparser2';

/** `rel` is null when absent (oEmbed discovery links often have only `type`). */
export type LinkTag = { rel: string | null; type: string | null; href: string };

export type HeadInfo = {
	title: string | null;
	/** 同じキーの最初の出現を返す。値は生のまま（エンティティは未デコード）。 */
	meta(key: `name:${string}` | `property:${string}`): string | undefined;
	links: LinkTag[];
};

/**
 * これより深い入れ子に達したら読むのをやめる。htmlparser2 はタグ 1 つごとに現在の深さに比例する手間がかかるため、
 * 深さに上限がないと入れ子の深いページで二次時間になる。実際のページはこれよりずっと浅い。
 */
export const MAX_DEPTH = 128;

// https://html.spec.whatwg.org/multipage/parsing.html#parsing-main-inforeign
// These start tags end foreign content even when htmlparser2 emits no corresponding close event.
const EXIT_FOREIGN = new Set([
	'b', 'big', 'blockquote', 'body', 'br', 'center', 'code', 'dd', 'div', 'dl', 'dt', 'em', 'embed',
	'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'hr', 'i', 'img', 'li', 'listing', 'menu', 'meta',
	'nobr', 'ol', 'p', 'pre', 'ruby', 's', 'small', 'span', 'strong', 'strike', 'sub', 'sup', 'table',
	'tt', 'u', 'ul', 'var',
]);
const SVG_INTEGRATION = new Set(['foreignObject', 'desc', 'title']);
const MATH_INTEGRATION = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);

function isIntegrationPoint(root: 'svg' | 'math', name: string, encoding?: string): boolean {
	if (root === 'svg') {
		return SVG_INTEGRATION.has(name);
	}

	return MATH_INTEGRATION.has(name) ||
		(name === 'annotation-xml' && /^(text\/html|application\/xhtml\+xml)$/i.test(encoding ?? ''));
}

/**
 * `</head>` か `<body>` に達するまでだけ読む軽量パーサ。
 * `<title>` が head の外にしかない場合に備え、head の後も title が取れるまでは title だけを探す。
 * head が終わり title も取れた時点でトークナイズを止め、残りの本文は読まない。
 * 入れ子が MAX_DEPTH を超えた時点でも止め、それまでに読めたものだけを返す。
 */
export function parseHead(html: string): HeadInfo {
	const metas = new Map<string, string>();
	const links: LinkTag[] = [];
	// Kept in an object: the parser callbacks change these during parser.write(), which plain `let`
	// narrowing would not see after it.
	const state: { title: string | null; headDone: boolean } = { title: null, headDone: false };
	let inTitle = false;
	let titleText = '';
	let depth = 0;
	// Track the outermost SVG/MathML root by depth. HTML inside an integration point such as
	// foreignObject belongs to that root and must not end it or supply a page title.
	let foreign: { name: 'svg' | 'math'; depth: number; integrationDepth: number } | null = null;
	// Nothing after this point can change the result. pause() stops the tokenizer right after the current
	// tag, even in the middle of the string written, so the rest of the page is never tokenized.
	const stopIfDone = () => {
		if (state.headDone && state.title !== null) {
			parser.pause();
		}
	};

	const parser = new Parser({
		// htmlparser2 types attribs as always present; an attribute that is not on the tag is undefined.
		onopentag(name, attrs: Record<string, string | undefined>) {
			depth++;
			if (depth > MAX_DEPTH) {
				parser.pause();

				return;
			}
			if (!foreign && (name === 'svg' || name === 'math')) {
				foreign = { name, depth, integrationDepth: 0 };
			} else if (foreign && !foreign.integrationDepth) {
				if (EXIT_FOREIGN.has(name) || (name === 'font' && ('color' in attrs || 'face' in attrs || 'size' in attrs))) {
					foreign = null;
				} else if (isIntegrationPoint(foreign.name, name, attrs['encoding'])) {
					foreign.integrationDepth = depth;
				}
			}
			if (name === 'title') {
				if (state.title === null && !foreign) {
					inTitle = true;
					titleText = '';
				}

				return;
			}
			if (state.headDone) {
				return;
			}
			if (name === 'body') {
				state.headDone = true;
				stopIfDone();
			} else if (name === 'meta') {
				const content = attrs['content'];

				if (content === undefined) {
					return;
				}
				for (const attr of ['name', 'property'] as const) {
					const value = attrs[attr];

					if (value === undefined) {
						continue;
					}
					const key = `${attr}:${value}`;

					if (!metas.has(key)) {
						metas.set(key, content);
					}
				}
			} else if (name === 'link') {
				const href = attrs['href'];

				if (href === undefined) {
					return;
				}
				links.push({ rel: attrs['rel'] ?? null, type: attrs['type'] ?? null, href });
			}
		},
		ontext(text) {
			if (inTitle) {
				titleText += text;
			}
		},
		onclosetag(name) {
			if (foreign?.depth === depth) {
				foreign = null;
			} else if (foreign?.integrationDepth === depth) {
				foreign.integrationDepth = 0;
			}
			depth--;
			if (name === 'title' && inTitle) {
				inTitle = false;
				state.title = titleText;
				stopIfDone();
			} else if (name === 'head') {
				state.headDone = true;
				stopIfDone();
			}
		},
	}, { decodeEntities: false });

	// While paused, end() does not resume: the rest stays untokenized.
	parser.write(html);
	parser.end();

	return {
		title: state.title,
		meta: key => metas.get(key),
		links,
	};
}
