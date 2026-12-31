"""Run a small API health load and energy-poisoning sanity scenario."""

import argparse
import asyncio
import json
import statistics
import time
from urllib.error import URLError
from urllib.request import urlopen


def classify(consumption: float, baseline: float = 120.0) -> str:
    """Mirror the study case thresholds without signing or storing fake events."""
    change = (consumption - baseline) / baseline * 100
    if consumption > max(baseline * 20, 10_000) or change >= 200:
        return "critique"
    if change >= 50:
        return "sensible"
    return "routine"


def request_health(url: str) -> float:
    started = time.perf_counter()
    with urlopen(url, timeout=5) as response:
        if response.status != 200:
            raise RuntimeError(f"API health returned HTTP {response.status}")
        json.load(response)
    return (time.perf_counter() - started) * 1000


async def run(url: str, count: int, concurrency: int) -> None:
    semaphore = asyncio.Semaphore(concurrency)

    async def one_request() -> float:
        async with semaphore:
            return await asyncio.to_thread(request_health, url)

    started = time.perf_counter()
    try:
        latencies = await asyncio.gather(*(one_request() for _ in range(count)))
    except (OSError, URLError, RuntimeError) as error:
        raise SystemExit(f"API inaccessible ({url}): {error}") from error

    report = {
        "endpoint": url,
        "requests": count,
        "concurrency": concurrency,
        "elapsed_seconds": round(time.perf_counter() - started, 3),
        "latency_ms_mean": round(statistics.mean(latencies), 2),
        "latency_ms_p95": round(sorted(latencies)[int((len(latencies) - 1) * 0.95)], 2),
        "energy_cases": {str(kwh): classify(kwh) for kwh in (120, 180, 450, 12_000)},
        "note": "Health GETs are real API traffic; energy cases are local classification only.",
    }
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8000/health")
    parser.add_argument("--requests", type=int, default=1000)
    parser.add_argument("--concurrency", type=int, default=25)
    args = parser.parse_args()
    if args.requests < 1 or args.concurrency < 1:
        parser.error("--requests and --concurrency must be positive")
    asyncio.run(run(args.url, args.requests, args.concurrency))
