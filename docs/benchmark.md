# Benchmark

[← README](../README.md)

Measured with the benchmark in [`packages/bench`](../packages/bench), which compares chiramiss (built from this
repository) with the official summaly Docker image under the same limits, against a local fake site, so that no
third-party site is contacted. See [its README](../packages/bench/README.md) for what each scenario measures and how
to reproduce the numbers (`pnpm bench`). The report below is pasted as is.

We ran each scenario three times on 2026-12-14 at commit
[`5c0223f`](https://github.com/tiramiss-community/chiramiss/commit/5c0223f4679a5582b33ab5f9f4308298fa31a87c),
which uses GET first for ordinary pages, against summaly 5.6.0.

**chiramiss summarizes a typical article page 11.0× faster than summaly** (median, no added network latency — the cost of summarizing itself; includes chiramiss's favicon-check cache: per page, summaly sent 1.0 `HEAD /favicon.ico` and chiramiss 0.0).

With a favicon URL unique to every page, so that chiramiss's favicon-check cache cannot answer: 8.3×.

Across page types: 2.5×–105.9×.

### S1: one request at a time (latency, ms)

| S1 (ms) | summaly p50 | summaly p95 | summaly origin requests / summary | summaly new connections / summary | chiramiss p50 | chiramiss p95 | chiramiss origin requests / summary | chiramiss new connections / summary | ratio (p50) | run-to-run p50 range |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| article, rtt 0ms | 22.8 | 27.1 | 3.0 | 0.0 | 2.1 | 2.9 | 1.0 | 0.0 | 11.0× | summaly 22.7–23.0; chiramiss 2.0–2.2 |
| article, rtt 50ms | 175.9 | 178.6 | 3.0 | 0.0 | 53.9 | 55.0 | 1.0 | 0.0 | 3.3× | summaly 175.8–175.9; chiramiss 53.7–54.4 |
| article, unique favicon URL, rtt 0ms | 23.2 | 27.5 | 3.0 | 0.0 | 2.8 | 4.0 | 2.0 | 0.0 | 8.3× | summaly 22.7–23.4; chiramiss 2.6–3.3 |
| article, unique favicon URL, rtt 50ms | 175.9 | 178.8 | 3.0 | 0.0 | 105.7 | 107.0 | 2.0 | 0.0 | 1.7× | summaly 175.7–176.2; chiramiss 105.4–106.1 |
| large, rtt 0ms | 621.4 | 643.1 | 3.0 | 0.0 | 5.9 | 19.1 | 1.0 | 0.0 | 105.9× | summaly 619.4–626.1; chiramiss 5.1–7.3 |
| large, rtt 50ms | 781.6 | 814.2 | 3.0 | 0.0 | 56.9 | 66.3 | 1.0 | 0.0 | 13.7× | summaly 780.0–785.0; chiramiss 56.2–57.5 |
| sjis, rtt 0ms | 21.8 | 26.2 | 3.0 | 0.0 | 2.1 | 3.0 | 1.0 | 0.0 | 10.6× | summaly 21.5–22.1; chiramiss 1.9–2.3 |
| sjis, rtt 50ms | 174.7 | 177.7 | 3.0 | 0.0 | 53.6 | 54.4 | 1.0 | 0.0 | 3.3× | summaly 174.4–175.0; chiramiss 53.5–53.8 |
| oembed, rtt 0ms | 6.2 | 7.7 | 4.0 | 0.0 | 2.5 | 4.2 | 2.0 | 0.0 | 2.5× | summaly 6.2–6.3; chiramiss 2.2–2.9 |
| oembed, rtt 50ms | 160.4 | 161.8 | 4.0 | 0.0 | 105.4 | 106.6 | 2.0 | 0.0 | 1.5× | summaly 160.0–160.6; chiramiss 104.8–105.9 |
| redirect, rtt 0ms | 23.8 | 28.1 | 4.0 | 0.0 | 2.5 | 3.5 | 2.0 | 0.0 | 9.7× | summaly 23.7–24.1; chiramiss 2.2–2.6 |
| redirect, rtt 50ms | 227.8 | 231.2 | 4.0 | 0.0 | 105.4 | 107.3 | 2.0 | 0.0 | 2.2× | summaly 227.8–227.9; chiramiss 104.9–106.0 |

### S2: concurrent load (rtt 50ms, article)

| S2 | summaly req/s | summaly p50 (ms) | summaly p99 (ms) | summaly errors | chiramiss req/s | chiramiss p50 (ms) | chiramiss p99 (ms) | chiramiss errors |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| concurrency 10 | 32.4 | 305.8 | 354.6 | 0.0% | 164.3 | 54.5 | 172.6 | 0.0% |
| concurrency 50 | 46.0 | 1079.5 | 1522.6 | 0.0% | 595.2 | 55.8 | 280.2 | 0.0% |
| concurrency 100 | 48.0 | 2070.6 | 3286.5 | 0.0% | 706.1 | 88.1 | 368.1 | 0.0% |

### S3: same URL requested many times (rtt 50ms, oEmbed page)

| S3 | summaly origin requests | summaly origin KiB | summaly new connections | summaly p50 (ms) | chiramiss origin requests | chiramiss origin KiB | chiramiss new connections | chiramiss p50 (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S3a (in-flight sharing) | 400 | 486.7 | 94.0 | 780.4 | 2 | 3.3 | 0.0 | 163.1 |
| S3b (in-flight sharing + result cache) | 400 | 369.6 | 4.0 | 162.5 | 2 | 3.3 | 0.0 | 1.3 |

### S4: resource use

CPU time is the container CPU consumed per summary while the measured requests ran (mean over runs; startup and warmup excluded). Peak memory is the highest memory use of the container while the measured requests ran (maximum over runs), from the cgroup's `memory.peak`. `memory.peak` counts from the container's start, so when the measured requests never went above the peak already reached during startup and warmup, only an upper bound is known: those cells read `≤ N`, where N is that earlier peak.

| S4 | summaly CPU ms / summary | summaly peak MiB | chiramiss CPU ms / summary | chiramiss peak MiB |
| --- | ---: | ---: | ---: | ---: |
| S1 | 144.83 | 136.0 | 5.01 | 123.1 |
| S2 | 25.06 | 226.9 | 1.92 | 108.1 |
| S3a | 9.00 | 150.6 | 0.65 | 81.4 |
| S3b | 9.96 | 73.0 | 1.47 | ≤ 70.9 |

### Notes

- Favicon check (S1, article, rtt 0ms): per summary, summaly sent 1.0 `HEAD /favicon.ico` and chiramiss 0.0. chiramiss caches the result of a favicon check per favicon URL for 5 minutes. Every page here links the same `/favicon.ico`, so after the warmup chiramiss answers the check from that cache, while summaly checks again for every page. This is production behaviour for pages of one site, not the cost of an isolated summary. The "article, unique favicon URL" rows give every page its own favicon URL so that the cache cannot answer; the difference from the "article" rows is what the cache saves.
- Connections (S1, article, rtt 0ms): per summary, summaly made 3.0 origin requests over 0.0 new connections, chiramiss 1.0 over 0.0. Fewer than 1.0 new connections per summary would mean connections were reused from one summary to the next. The S1 table lists both numbers for every page.
- Large page (105.9× at rtt 0ms): the page is a short `<head>` followed by about 1.5 MB of body. The origin sent 1.43 MiB per summary to summaly and 1.43 MiB to chiramiss, so both downloaded the whole page. chiramiss tokenizes the HTML only up to `</head>` and stops; summaly parses the whole document. Most of this gap is parsing work that chiramiss skips.
- The origin is a fake server on a private network (`origin.bench`); no third-party site is contacted. `rtt` is a delay added at the origin by a TCP proxy, in milliseconds of round-trip time.
- S1 and S2 use a distinct URL for every request, so neither target can answer from its result cache.

### Environment

- Started: 2026-12-14T11:46:49.566Z
- chiramiss: commit 5c0223f4679a5582b33ab5f9f4308298fa31a87c, working tree clean, Node 26.13.1
- summaly: image ghcr.io/misskey-dev/summaly:5.6.0, digest ghcr.io/misskey-dev/summaly@sha256:1d3785156565ce9ba6809879d60c3cdb963f0ec00acaba5d8cb7b88dde3ee3ff, Node 26.13.1
- Limits per target: 2 CPUs, 1g memory
- Host: Intel(R) Core(TM) i7-14700K, 28 logical CPUs, 31.2 GiB RAM, Linux 6.18.40.1-microsoft-standard-WSL2, Docker 29.8.1
