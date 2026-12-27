// Derived from misskey-dev/summaly (MIT)
import { amazon } from './amazon.js';
import { bluesky } from './bluesky.js';
import { branchioDeeplinks } from './branchio-deeplinks.js';
import { npm } from './npm.js';
import { nvd } from './nvd.js';
import type { Provider } from './provider.js';
import { twitter } from './twitter.js';
import { wikipedia } from './wikipedia.js';

/**
 * Built-in providers are tried before custom plugins. The first whose `test()` matches is used.
 */
export const builtinProviders: Provider[] = [
	amazon,
	bluesky,
	wikipedia,
	branchioDeeplinks,
	nvd,
	npm,
	twitter,
];
