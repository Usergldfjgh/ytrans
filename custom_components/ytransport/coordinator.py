"""DataUpdateCoordinator for YTransport."""
import asyncio
import json
import logging
import re
from urllib.parse import urlparse
from datetime import timedelta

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

    parts = [part for part in urlparse(raw_input).path.split("/") if part]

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
    """РР·РІР»РµРєР°РµС‚ С‡РёСЃР»РѕРІРѕР№ ID РѕСЃС‚Р°РЅРѕРІРєРё РёР· СЃС‚СЂРѕРєРё РёР»Рё СЃСЃС‹Р»РєРё."""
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
) -> dict:
    """РџР°СЂСЃРёРЅРі РґР°РЅРЅС‹С… РїРѕ РѕСЃС‚Р°РЅРѕРІРєРµ РёР· HTML-РєРѕРґР° РЇРЅРґРµРєСЃ.РљР°СЂС‚."""
    parsed_name = default_name
    title_m = re.search(r"РћСЃС‚Р°РЅРѕРІРєР° [В«\"]([^В»\"]+)[В»\"]", html)
    if title_m:
        parsed_name = title_m.group(1)

    scripts = re.findall(r"<script[^>]*>(.*?)</script>", html, re.DOTALL)
    transports = None

    for s in scripts:
        if "BriefSchedule" in s and "transports" in s:
            try:
                data = json.loads(s)

                def extract(d):
                    if isinstance(d, dict):
                        if "transports" in d and isinstance(d["transports"], list):
                            return d["transports"]
                        for v in d.values():
                            res = extract(v)
                            if res:
                                return res
                    elif isinstance(d, list):
                        for item in d:
                            res = extract(item)
                            if res:
                                return res
                    return None

                transports = extract(data)
                if transports:
                    break
            except Exception:
                continue

    routes_dict = {}
    routes_list = []
    nearest_bus = "РќРµС‚ СЂРµР№СЃРѕРІ"
    nearest_time = "99:99"

    if transports:
        for t in transports:
            name = str(t.get("name", "")).strip()
            if not name:
                continue
            line_id = str(t.get("lineId", ""))
            times = []

            # РџРµСЂРІР°СЏ/РєРѕРЅРµС‡РЅР°СЏ РѕСЃС‚Р°РЅРѕРІРєРё Рё РІСЂРµРјСЏ РѕС‚РїСЂР°РІР»РµРЅРёСЏ РёР· РїРѕС‚РѕРєР° (thread).
            first_stop = None
            last_stop = None
            departure_time = None
            thread_id = None
            for thread in t.get("threads", []):
                essence = thread.get("EssentialStops", []) or []
                for st in essence:
                    info = st.get("info", {}) or {}
                    if st.get("name"):
                        if info.get("firstStop"):
                            first_stop = st.get("name")
                        if info.get("lastStop"):
                            last_stop = st.get("name")
                if not departure_time:
                    departure_time = thread.get("BriefSchedule", {}).get("departureTime")
                if not thread_id:
                    thread_id = thread.get("threadId")
                for ev in thread.get("BriefSchedule", {}).get("Events", []):
                    time_val = ev.get("Estimated", {}).get("text") or ev.get(
                        "Scheduled", {}
                    ).get("text")
                    if time_val and time_val not in times:
                        times.append(time_val)

            if not times and not first_stop:
                continue

            next_time = times[0] if times else departure_time or ""

            route_data = {
                "route": name,
                "next": next_time,
                "times": times[:5],
                "line_id": line_id,
                "thread_id": thread_id or "",
                "first_stop": first_stop or "",
                "last_stop": last_stop or "",
                "departure_time": departure_time or "",
                "map_url": f"https://yandex.ru/maps/20/{city_slug}/?masstransit%5BlineId%5D={line_id}&l=masstransit",
            }
            routes_dict[name] = route_data
            routes_list.append(route_data)

            if next_time and next_time < nearest_time:
                nearest_time = next_time
                nearest_bus = f"в„–{name} РІ {next_time}"

    routes_list.sort(key=lambda x: (1 if not x.get("next") else 0, x.get("next", "")))

    return {
        "stop_name": parsed_name,
        "nearest": nearest_bus,
        "routes": routes_list,
        "routes_dict": routes_dict,
    }


class YandexBusCoordinator(DataUpdateCoordinator):  # pragma: no cover
    """РљРѕРѕСЂРґРёРЅР°С‚РѕСЂ РѕРїСЂРѕСЃР° РЇРЅРґРµРєСЃ.РљР°СЂС‚ Р±РµР· Р±Р»РѕРєРёСЂРѕРІРєРё РїРѕС‚РѕРєРѕРІ."""

    def __init__(
        self,
        hass: HomeAssistant,
        stop_id: str,
        stop_name: str,
        scan_interval: int,
        city_slug: str = DEFAULT_CITY_SLUG,
    ) -> None:
        super().__init__(
            hass,
            _LOGGER,
            name=f"{DOMAIN}_{city_slug}_{stop_id}",
            update_interval=timedelta(seconds=scan_interval),
        )
        self.stop_id = extract_stop_id(stop_id)
        self.city_slug = city_slug
        self.stop_name = stop_name
        self.session = async_get_clientsession(hass)
        self._last_good: dict | None = None
        self._consecutive_failures = 0

    async def _async_update_data(self) -> dict:
        url = f"https://yandex.ru/maps/20/{self.city_slug}/stops/{self.stop_id}/?l=masstransit"

        # РќРµСЃРєРѕР»СЊРєРѕ РїРѕРїС‹С‚РѕРє СЃ РєРѕСЂРѕС‚РєРёРј РёРЅС‚РµСЂРІР°Р»РѕРј РјРµР¶РґСѓ РЅРёРјРё (СЂРµС‚СЂР°Рё РїСЂРё СЃР±РѕРµ СЃРµС‚Рё).
        last_err: Exception | None = None
        for attempt in range(3):
            try:
                async with asyncio.timeout(12):
                    response = await self.session.get(url, headers=HEADERS)
                    if response.status != 200:
                        raise UpdateFailed(f"РћС€РёР±РєР° РЇРЅРґРµРєСЃ.РљР°СЂС‚: HTTP {response.status}")
                    html = await response.text()
            except Exception as err:  # noqa: BLE001
                last_err = err
                _LOGGER.warning(
                    "ytransport: СЃРµС‚РµРІР°СЏ РѕС€РёР±РєР° (РїРѕРїС‹С‚РєР° %s/%s): %s",
                    attempt + 1, 3, err,
                )
                if attempt < 2:
                    await asyncio.sleep(1.5 * (attempt + 1))
                continue

            # HTTP 200, РЅРѕ СЃРѕРґРµСЂР¶Р°С‚РµР»СЊРЅРѕ РјСѓСЃРѕСЂ (РєР°РїС‡Р°/СЂРµРґРёСЂРµРєС‚/РїСѓСЃС‚Р°СЏ СЃС‚СЂР°РЅРёС†Р°).
            if not html or len(html) < 500 or "РЇРЅРґРµРєСЃ" not in html:
                last_err = ValueError("РџСѓСЃС‚РѕР№ РёР»Рё РЅРµ-СЃРµСЂРІРёСЃРЅС‹Р№ РѕС‚РІРµС‚ РЇРЅРґРµРєСЃ.РљР°СЂС‚")
                _LOGGER.warning("ytransport: РїРѕРґРѕР·СЂРёС‚РµР»СЊРЅС‹Р№ РѕС‚РІРµС‚ (len=%s)", len(html))
                if attempt < 2:
                    await asyncio.sleep(1.5 * (attempt + 1))
                continue

            data = parse_yandex_stop_html(html, self.stop_name, self.city_slug)

            # Р•СЃР»Рё РїРѕРґРѕР·СЂРёС‚РµР»СЊРЅРѕ РїСѓСЃС‚Рѕ (0 РјР°СЂС€СЂСѓС‚РѕРІ) вЂ” РІРѕР·РјРѕР¶РЅРѕ, РёР·РјРµРЅРёР»Р°СЃСЊ СЃС‚СЂСѓРєС‚СѓСЂР°
            # РёР»Рё СЏРЅРґРµРєСЃ РІРµСЂРЅСѓР» РЅРµ С‚Рѕ. РќРµ РїРµСЂРµР·Р°РїРёСЃС‹РІР°РµРј РїРѕСЃР»РµРґРЅРёРµ С…РѕСЂРѕС€РёРµ РґР°РЅРЅС‹Рµ.
            if not data.get("routes"):
                _LOGGER.warning(
                    "ytransport: РїР°СЂСЃРµСЂ РІРµСЂРЅСѓР» РїСѓСЃС‚РѕР№ СЃРїРёСЃРѕРє РјР°СЂС€СЂСѓС‚РѕРІ (stop %s)",
                    self.stop_id,
                )
                if self._last_good:
                    return self._last_good
                # РќРµС‚ РїРѕСЃР»РµРґРЅРёС… РґР°РЅРЅС‹С… вЂ” РІРµСЂРЅС‘Рј СЃС‚СЂСѓРєС‚СѓСЂСѓ СЃ В«РЅРµС‚ СЂРµР№СЃРѕРІВ», РЅРµ РїР°РґР°РµРј.
                return data

            if data.get("stop_name"):
                self.stop_name = data["stop_name"]

            self._last_good = data
            self._consecutive_failures = 0
            return data

        self._consecutive_failures += 1
        _LOGGER.warning(
            "ytransport: %s РїРѕРґСЂСЏРґ РЅРµСѓРґР°С‡РЅС‹С… РѕРїСЂРѕСЃРѕРІ (stop %s)",
            self._consecutive_failures, self.stop_id,
        )
        # РћС‚РґР°С‘Рј РїРѕСЃР»РµРґРЅРёРµ С…РѕСЂРѕС€РёРµ РґР°РЅРЅС‹Рµ, РµСЃР»Рё Р±С‹Р»Рё вЂ” СЃРµРЅСЃРѕСЂ РЅРµ В«СѓРјРёСЂР°РµС‚В».
        if self._last_good:
            return self._last_good
        raise UpdateFailed(f"РћС€РёР±РєР° Р·Р°РїСЂРѕСЃР° РґР°РЅРЅС‹С… РЇРЅРґРµРєСЃ.РљР°СЂС‚: {last_err}")

