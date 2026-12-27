// Derived from misskey-dev/summaly 6.0.0 (MIT)
import { describe, expect, test } from 'vitest';
import { withYouTubeStart } from '@/extract/youtube.js';

describe('withYouTubeStart', () => {
	const embed = 'https://www.youtube.com/embed/ID';
	const page = 'https://www.youtube.com/watch?v=ID';

	test.each([
		['260', 260], ['260s', 260], ['4m20s', 260], ['4m20', 260], ['1h', 3600], ['1h2m3s', 3723], ['2m', 120],
	] as const)('t=%s → start=%d', (time, start) => {
		expect(withYouTubeStart(new URL(`${page}&t=${time}`), embed)).toBe(`${embed}?start=${start}`);
	});

	test.each(['youtube.com', 'm.youtube.com', 'music.youtube.com', 'www.youtube.com', 'youtu.be'])('%s の開始位置を引き継ぐ', host => {
		expect(withYouTubeStart(new URL(`https://${host}/ID?t=20`), embed)).toBe(`${embed}?start=20`);
	});

	test.each(['0', '', 's', '1x', '-5', '4:20', '9'.repeat(400)])('無効な t=%s は無視する', time => {
		expect(withYouTubeStart(new URL(`${page}&t=${time}`), embed)).toBe(embed);
	});

	test.each([
		[page, embed],
		['https://www.youtube.com.example/ID?t=20', embed],
		[page + '&t=20', embed + '?start=5'],
		[page + '&t=20', 'https://player.example/embed/ID'],
		[page + '&t=20', page],
		[page + '&t=20', 'not a url'],
	])('対象外のページやプレイヤーは変更しない %s %s', (url, player) => {
		expect(withYouTubeStart(new URL(url), player)).toBe(player);
	});
});
