# chiramiss

chiramiss generates URL previews for Misskey, tiramiss and endolphin. In our [benchmarks](#performance) it used
less CPU and memory under concurrent load and sent fewer requests to linked sites than
[summaly 5.6.0](https://github.com/misskey-dev/summaly/tree/5.6.0).

Give it a URL to get the page title, description, thumbnail, icon, oEmbed player and other preview data.

- **Library**: [`@tiramiss-community/chiramiss`](https://www.npmjs.com/package/@tiramiss-community/chiramiss) on npm.
  A drop-in replacement for `@misskey-dev/summaly` v5.5.2.
- **Server**: the Docker image `ghcr.io/tiramiss-community/chiramiss` (linux/amd64, linux/arm64).
  Works as the "summary proxy" of a Misskey server (`urlPreviewSummaryProxyUrl`).

## Why chiramiss?

- **Reduce traffic to linked sites.** When many timelines request the same URL with the same settings, chiramiss
  shares one fetch per process by default. It caches successful previews for 5 minutes and failures for 30 seconds.
- **Use less CPU and memory.** For most pages, chiramiss stops parsing at the end of `<head>`, skipping the work
  of building a DOM for the entire page.
- **Block private IP addresses before connecting.** By default, chiramiss checks every redirect hop as well as
  oEmbed and favicon requests.
- **Keep concurrent calls independent.** Each call uses its own settings, including the HTTP `agent`.
- **Route outbound traffic through an HTTP(S) proxy.** The standalone server keeps private IP blocking in effect.
- **Preview posts on X and share YouTube timestamps.** X previews show the author and post text. YouTube
  players start at the time specified by the link's `t` parameter.

## Performance

When 100 clients requested a preview of the same oEmbed URL at once, the site received **2 HTTP requests**
from chiramiss and **400** from summaly. With 100 clients requesting distinct articles, chiramiss served
**14.7× as many previews per second**.

| Metric | summaly 5.6.0 | chiramiss |
|:-------|--------------:|----------:|
| Requests to the site for 100 simultaneous previews of one oEmbed URL | 400 | **2** |
| Article previews per second at 100 concurrent requests | 48.0 | **706.1** |
| Mean CPU time per preview under concurrent load | 25.06 ms | **1.92 ms** |
| Peak memory under concurrent load | 226.9 MiB | **108.1 MiB** |
| Median article latency with 50 ms round-trip delay | 175.9 ms | **53.9 ms** |
| Median article latency with no added delay | 22.8 ms | **2.1 ms** |

We tested chiramiss [`5c0223f`](https://github.com/tiramiss-community/chiramiss/commit/5c0223f4679a5582b33ab5f9f4308298fa31a87c)
and summaly on 2026-12-14 against a simulated site, with 2 CPUs and 1 GiB of memory per server.
Concurrent tests used a 50 ms round-trip delay. CPU and memory figures cover 10, 50 and 100 concurrent requests.

The article tests used distinct URLs with a shared favicon. chiramiss reused the favicon check from warmup,
while summaly checked it for every page. With a unique favicon URL per article, the speedup fell from **3.3×**
to **1.7×** at 50 ms and from **11.0×** to **8.3×** with no added delay.

See the [full report](docs/benchmark.md) for measurement details and the [benchmark guide](packages/bench/README.md)
to reproduce the tests.

## Quick start

Requires Node.js `^22.22.2 || ^24.17.0 || >=26.4.0`. ESM only.

### Library

```sh
npm install @tiramiss-community/chiramiss
```

```ts
import { summarize } from '@tiramiss-community/chiramiss';

const summary = await summarize('https://example.com/', { lang: 'ja-JP' });
```

See the [library guide](docs/library.md) for options, caching, custom plugins and proxies.

### Docker server

```sh
docker run --rm -p 127.0.0.1:3000:3000 ghcr.io/tiramiss-community/chiramiss:latest
curl 'http://127.0.0.1:3000/?url=https://example.com/'
```

> [!WARNING]
> The server fetches any URL its clients ask for. Do not expose it to the internet; let only your Misskey server
> reach it.

See the [server guide](docs/server.md) for Docker Compose, configuration, HTTP API and deployment details.

## Using it in Misskey

Use the library as an npm alias for `@misskey-dev/summaly`, import it directly, or run the standalone server
and set its URL as "Summary proxy URL" (`urlPreviewSummaryProxyUrl`) in the control panel.

The [Misskey guide](docs/misskey.md) covers all three approaches. The
[compatibility guide](docs/compatibility.md) describes upstream aliases and behavior differences.

## Documentation

| Guide | What it covers |
|:------|:---------------|
| [Misskey integration](docs/misskey.md) | npm alias, direct imports, summary proxy setup |
| [Library](docs/library.md) | Usage, options, caching, plugins, outbound proxies |
| [Standalone server](docs/server.md) | Docker, Compose, HTTP API, environment variables, operation |
| [summaly compatibility](docs/compatibility.md) | Interface compatibility, aliases, behavior differences, known limitations |
| [Benchmark](docs/benchmark.md) | Full results, measurement conditions, notes and environment |
| [Publishing](docs/publishing.md) | Maintainer release setup (Japanese) |

## About ChiramissBot

If you found `ChiramissBot` in your access logs, this section is for you.

```
ChiramissBot/<version> (+https://github.com/tiramiss-community/chiramiss#readme)
```

**What it does.** ChiramissBot makes link previews. When a user of a Misskey-family server (or another service
that uses chiramiss) posts a URL, the server fetches that page once to build the preview card shown with the post
(title, description, thumbnail). Besides the page itself it may fetch what the page names for the preview (its
oEmbed endpoint and favicon) and follow its redirects. For Wikipedia, NVD, npm and X posts it reads their public API
instead of the page's HTML: a posted URL of such a site gets only a HEAD to follow its redirects, and when a URL of
another site redirects there, the GET that followed the redirects stops reading the page once the redirects land on
it. It does not crawl and does not follow other links. chiramiss keeps the summary only in a short-lived cache.

**When it accesses your site.** Only when a URL of your site has been posted and its preview is needed. Concurrent
requests for the same URL are merged into one and the result is cached for a few minutes, so a post that spreads
quickly does not turn into a burst of requests to your site.

**How to identify it.** By the User-Agent above. ChiramissBot is not a central crawler: each server that uses
chiramiss fetches pages itself, from its own IP addresses, so there is no fixed IP range. Server administrators can
change the User-Agent; Misskey-family servers in particular usually send `SummalyBot/<version> (<server URL>; +...)`
instead (see [Known limitations](docs/compatibility.md#known-limitations)), which names the server that made the request.

**Contact.** Please open an issue at <https://github.com/tiramiss-community/chiramiss/issues>.
For problems with requests from one particular server, contacting that server's administrator is usually faster.

## License and credits

[MIT](./LICENSE).

chiramiss is derived from [misskey-dev/summaly](https://github.com/misskey-dev/summaly)
(Copyright (c) 2016-2024 syuilo, MIT). Files derived from summaly carry a `Derived from misskey-dev/summaly (MIT)`
header, and the [LICENSE](./LICENSE) keeps summaly's copyright notice. Thanks to the summaly authors and contributors.
