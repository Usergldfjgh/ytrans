"""Sensors for YTransport."""
from homeassistant.components.sensor import SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import CONF_STOP_NAME, CONF_TRACKED_ROUTES, DOMAIN
from .coordinator import YandexBusCoordinator


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    """Создание сенсоров."""
    coordinator: YandexBusCoordinator = hass.data[DOMAIN][entry.entry_id]

    entities: list[SensorEntity] = [YandexBusMainSensor(coordinator, entry)]

    current_data = entry.options if entry.options else entry.data
    tracked_routes = current_data.get(CONF_TRACKED_ROUTES)

    if tracked_routes is None:
        if coordinator.data:
            tracked_routes = list(coordinator.data.get("routes_dict", {}).keys())
        else:
            tracked_routes = []

    for route_num in tracked_routes:
        entities.append(YandexBusRouteSensor(coordinator, entry, str(route_num)))

    async_add_entities(entities)


class YandexBusMainSensor(CoordinatorEntity, SensorEntity):
    """Главный сенсор остановки (совместим с карточками транспорта)."""

    def __init__(self, coordinator: YandexBusCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator)
        self.entry = entry
        self._attr_unique_id = (
            f"ytransport_{coordinator.city_slug}_stop_{coordinator.stop_id}"
        )
        name = (coordinator.data or {}).get("stop_name") or entry.data.get(CONF_STOP_NAME)
        self._attr_name = name
        self._attr_icon = "mdi:bus-stop"

    @property
    def native_value(self) -> str:
        if not self.coordinator.data:
            return "Нет данных"
        return self.coordinator.data.get("nearest", "Нет данных")

    @property
    def extra_state_attributes(self) -> dict:
        if not self.coordinator.data:
            return {}
        return {
            "city_slug": self.coordinator.city_slug,
            "city_region_id": self.coordinator.city_region_id,
            "stop_id": self.coordinator.stop_id,
            "stop_name": self.coordinator.data.get("stop_name"),
            "routes": self.coordinator.data.get("routes", []),
        }


class YandexBusRouteSensor(CoordinatorEntity, SensorEntity):
    """Индивидуальный сенсор выбранного автобуса."""

    def __init__(self, coordinator: YandexBusCoordinator, entry: ConfigEntry, route: str) -> None:
        super().__init__(coordinator)
        self.entry = entry
        self.route = str(route)
        name = (coordinator.data or {}).get("stop_name") or entry.data.get(CONF_STOP_NAME)
        self._attr_unique_id = (
            f"ytransport_{coordinator.city_slug}_{coordinator.stop_id}_route_{self.route}"
        )

        transport_names = {
            "bus": "Автобус",
            "minibus": "Маршрутка",
            "tram": "Трамвай",
            "tramway": "Трамвай",
            "trolleybus": "Троллейбус",
        }
        transport_type = (
            (coordinator.data or {}).get("routes_dict", {}).get(self.route, {}).get("transport_type", "bus")
        )
        transport_name = transport_names.get(transport_type, "Транспорт")

        self._attr_name = f"{name} — {transport_name} {self.route}"
        self._attr_icon = {
            "bus": "mdi:bus",
            "minibus": "mdi:van-passenger",
            "tram": "mdi:tram",
            "tramway": "mdi:tram",
            "trolleybus": "mdi:bus",
        }.get(transport_type, "mdi:bus")



    @property
    def native_value(self) -> str:
        if not self.coordinator.data:
            return "Нет рейсов"

        route_info = self.coordinator.data.get("routes_dict", {}).get(self.route)
        if not route_info:
            return "Нет рейсов"

        return route_info.get("next") or "Нет ближайших рейсов"


    @property
    def extra_state_attributes(self) -> dict:
        if not self.coordinator.data:
            return {"route": self.route, "next_times": []}
        route_info = self.coordinator.data.get("routes_dict", {}).get(self.route, {})
        return {
            "route": self.route, "transport_type": route_info.get("transport_type", "bus"),
            "no_boarding": route_info.get("no_boarding", False),
            "next_times": route_info.get("times", []),
            "map_url": route_info.get("map_url"),
            "stop_name": self.coordinator.data.get("stop_name"),
        }
