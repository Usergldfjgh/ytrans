
"""DataUpdateCoordinator for YTransport."""

import asyncio
import json
import logging
import re
from datetime import timedelta
from urllib.parse import urlparse

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .const import DEFAULT_CITY_SLUG, DOMAIN

_LOGGER = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7",
}


def extract_city_slug(raw_input: str) -> str:
    """Extract city slug from a Yandex Maps stop URL."""
    if not raw_input:
        return DEFAULT_CITY_SLUG

    url = raw_input.strip()
    if "://" not in url:
        url = f"https://{url}"

    parts = [part for part in urlparse(url).path.split("/") if part]

    if "stops" in parts:
        index = parts.index("stops")
        if index > 0:
            candidate = parts[index - 1]
            if (
                re.fullmatch(r"[a-zA-Z0-9_-]+", candidate)
                and not candidate.isdigit()
                and candidate not in {"maps", "org"}
            ):
                return candidate.lower()

    return DEFAULT_CITY_SLUG


def extract_stop_id(raw_input: str) -> str:
    """Extract the numeric stop ID from a string or URL."""
    if not raw_input:
        return ""

    match = re.search(r"(\d{6,12})", raw_input)
    if match:
        return match.group(1)

    return raw_input.strip()


def parse_yandex_stop_html(
    html: str,
    default_name: str,
    city_slug: str = DEFAULT_CITY_SLUG,
#    stop_id_prefix: str = "stop__",
) -> dict:
    """Parse public transport data from Yandex Maps HTML."""
    parsed_name = default_name

    title_m = re.search(r'Остановка [«"]([^»"]+)[»"]', html)
    if title_m:
        parsed_name = title_m.group(1)

    scripts = re.findall(r"<script[^>]*>(.*?)</script>", html, re.DOTALL)
    transports = None

    def extract(data):
        if isinstance(data, dict):
            if "transports" in data and isinstance(data["transports"], list):
                return data["transports"]
            for value in data.values():
                result = extract(value)
                if result:
                    return result
        elif isinstance(data, list):
            for item in data:
                result = extract(item)
                if result:
                    return result
        return None

    for script in scripts:
        if "BriefSchedule" in script and "transports" in script:
            try:
                data = json.loads(script)
                transports = extract(data)
                if transports:
                    break
            except (json.JSONDecodeError, TypeError):
                continue

    routes_dict = {}
    routes_list = []
    nearest_bus = "Нет рейсов"
    nearest_time = "99:99"

    if transports:
        for transport in transports:

            name = str(transport.get("name", "")).strip()
            if not name:
                continue

            line_id = str(transport.get("lineId", ""))
            transport_type = (
                transport.get("type")
                or next(iter(transport.get("Types", [])), "bus")
            )
            times = []

            first_stop = None
            last_stop = None
            departure_time = None
            thread_id = None

            for thread in transport.get("threads", []):
                essence = thread.get("EssentialStops", []) or []

                for stop in essence:
                    info = stop.get("info", {}) or {}
                    if stop.get("name"):
                        if info.get("firstStop"):
                            first_stop = stop.get("name")
                        if info.get("lastStop"):
                            last_stop = stop.get("name")

                schedule = thread.get("BriefSchedule", {}) or {}

#                _LOGGER.warning(
#                    "YTransport: route %s, noBoarding=%s",
#                    name,
#                    thread.get("noBoarding"),
#                 )

#                _LOGGER.warning(
#                    "YTransport: route %s, thread fields: %s, BriefSchedule: %s",
#                    name,
#                    list(thread.keys()),
#                    schedule,
#                )

                if not departure_time:
                    departure_time = schedule.get("departureTime")
                if not thread_id:
                    thread_id = thread.get("threadId")

                # Обычное расписание с конкретным временем.
                for event in schedule.get("Events", []):
                    time_val = (
                        event.get("Estimated", {}).get("text")
                        or event.get("Scheduled", {}).get("text")
                    )
                    if time_val and time_val not in times:
                        times.append(time_val)

                # Интервальное расписание, например "15 мин".
                if not times:
                    frequencies = schedule.get("Frequencies", []) or []
                    for frequency in frequencies:
                        interval = frequency.get("text")
                        if interval and interval not in times:
                            times.append(interval)

            if not times and not first_stop:
                continue

            next_time = times[0] if times else departure_time or ""
            threads = transport.get("threads", []) or []
            no_boarding = bool(threads) and all(thread.get("noBoarding", False) for thread in threads)

            route_data = {
                "route": name, "transport_type": transport_type,
                "no_boarding": no_boarding,
                "next": next_time,
                "times": times[:5],
                "line_id": line_id,
                "thread_id": thread_id or "",
                "first_stop": first_stop or "",
                "last_stop": last_stop or "",
                "departure_time": departure_time or "",
                "map_url": (
                    f"https://yandex.ru/maps/20/{city_slug}/"
                    f"?masstransit%5BlineId%5D={line_id}&l=masstransit"
                ),
            }

            routes_dict[name] = route_data
            routes_list.append(route_data)

            if next_time and next_time < nearest_time:
                nearest_time = next_time
                nearest_bus = f"№{name} в {next_time}"

    routes_list.sort(
        key=lambda item: (
            1 if not item.get("next") else 0,
            item.get("next", ""),
        )
    )

    return {
        "stop_name": parsed_name,
        "nearest": nearest_bus,
        "routes": routes_list,
        "routes_dict": routes_dict,
    }


class YandexBusCoordinator(DataUpdateCoordinator):  # pragma: no cover
    """Coordinate Yandex Maps updates without blocking the event loop."""

    def __init__(
        self,
        hass: HomeAssistant,
        stop_id: str,
        stop_name: str,
        scan_interval: int,
        city_slug: str = DEFAULT_CITY_SLUG,
        stop_id_prefix: str = "stop__",
    ) -> None:
        super().__init__(
            hass,
            _LOGGER,
            name=f"{DOMAIN}_{city_slug}_{stop_id}",
            update_interval=timedelta(seconds=scan_interval),
        )
        self.stop_id = extract_stop_id(stop_id)
        self.stop_id_prefix = stop_id_prefix
        self.city_slug = city_slug
        self.city_region_id = None
        self.stop_name = stop_name
        self.session = async_get_clientsession(hass)
        self._last_good: dict | None = None
        self._consecutive_failures = 0

    async def _async_update_data(self) -> dict:
        url = (
            f"https://yandex.ru/maps/20/{self.city_slug}/"
            f"stops/{self.stop_id_prefix}{self.stop_id}/?l=masstransit"
        )

        last_err: Exception | None = None

        for attempt in range(3):
            try:
                async with asyncio.timeout(12):
                    response = await self.session.get(url, headers=HEADERS)
                    _LOGGER.warning("YANDEX FINAL URL: %s", response.url)
                    if response.status != 200:
                        raise UpdateFailed(
                            f"Yandex Maps HTTP error: {response.status}"
                        )
                    html = await response.text()
                    canonical = re.search(
                        r'<link[^>]+rel=["\']canonical["\'][^>]+href=["\']https://yandex\.ru/maps/(\d+)/',
                        html,
                    )

                    if canonical:
                        self.city_region_id = canonical.group(1)


            except Exception as err:  # noqa: BLE001
                last_err = err
                _LOGGER.warning(
                    "YTransport: network error (attempt %s/3): %s",
                    attempt + 1,
                    err,
                )
                if attempt < 2:
                    await asyncio.sleep(1.5 * (attempt + 1))
                continue

            if not html or len(html) < 500:
                last_err = ValueError("Empty or invalid Yandex Maps response")
                _LOGGER.warning(
                    "YTransport: suspicious response (len=%s)",
                    len(html),
                )
                if attempt < 2:
                    await asyncio.sleep(1.5 * (attempt + 1))
                continue

            data = parse_yandex_stop_html(
                html,
                self.stop_name,
                self.city_slug,
            )

            if not data.get("routes"):
                _LOGGER.warning(
                    "YTransport: parser returned no routes for stop %s",
                    self.stop_id,
                )
                if self._last_good:
                    return self._last_good
                return data

            if data.get("stop_name"):
                self.stop_name = data["stop_name"]

            self._last_good = data
            self._consecutive_failures = 0
            return data

        self._consecutive_failures += 1
        _LOGGER.warning(
            "YTransport: %s consecutive update failures (stop %s)",
            self._consecutive_failures,
            self.stop_id,
        )

        if self._last_good:
            return self._last_good

        raise UpdateFailed(
            f"Yandex Maps data request failed: {last_err}"
        )
