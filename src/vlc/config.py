"""Carga, fusión y validación de configuración YAML para el simulador VLC."""

from __future__ import annotations

from copy import deepcopy
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any
import math
import yaml


@dataclass
class ExperimentConfig:
    name: str = "e0_baseline"
    description: str = ""
    seed: int = 42
    n_realizations: int = 1000
    n_bits_mc: int = 100_000
    ber_target: float = 1e-3
    sweep: dict[str, Any] = field(default_factory=dict)


@dataclass
class GeometryConfig:
    room_length_m: float = 20.0
    room_width_m: float = 20.0
    ceiling_height_m: float = 5.0
    tx_position_m: list[float] = field(default_factory=lambda: [0.0, 0.0, 5.0])
    tx_normal: list[float] = field(default_factory=lambda: [0.0, 0.0, -1.0])
    rx_height_m: float = 1.0
    rx_lateral_offset_m: float = 0.0
    rx_normal: list[float] = field(default_factory=lambda: [0.0, 0.0, 1.0])

    @property
    def rx_position_m(self) -> list[float]:
        return [
            self.tx_position_m[0] + self.rx_lateral_offset_m,
            self.tx_position_m[1],
            self.rx_height_m,
        ]

    @property
    def distance_m(self) -> float:
        rx = self.rx_position_m
        tx = self.tx_position_m
        return math.sqrt(sum((a - b) ** 2 for a, b in zip(tx, rx)))

    @property
    def vertical_separation_m(self) -> float:
        """Separación vertical LED-receptor dz = |z_tx - h_rx| (m)."""
        return abs(self.tx_position_m[2] - self.rx_height_m)

    def lateral_offset_for_distance(self, distance_m: float) -> float:
        """Desplazamiento lateral que produce la distancia LED-PD pedida (d >= dz)."""
        dz = self.vertical_separation_m
        d_val = float(distance_m)
        if d_val < dz:
            raise ValueError(f"distance_m ({d_val}) no puede ser menor que dz ({dz})")
        return math.sqrt(d_val ** 2 - dz ** 2)


@dataclass
class TransmitterConfig:
    p_t_25_w: float = 1.0
    half_angle_deg: float = 60.0
    data_rate_bps: float = 1e6
    p_disip_w: float = 3.0
    r_th_k_per_w: float = 20.0
    k_t_per_k: float = 0.003


@dataclass
class ReceiverConfig:
    area_m2: float = 1e-4
    responsivity_a_per_w: float = 0.53
    filter_transmittance: float = 1.0
    refractive_index: float = 1.5
    fov_deg: float = 60.0
    i_bg_a: float = 1e-3
    scale_i_bg_with_fov: bool = True
    fov_ref_deg: float = 60.0
    noise_bandwidth_hz: float = 1e6
    r_f_ohm: float = 1e4


@dataclass
class DustConfig:
    model: str = "fixed"
    beta_per_m: float = 0.0
    sigma_ln: float = 0.0
    beta_max_per_m: float = 1.5
    alpha: float = 2.0
    beta_shape: float = 5.0


@dataclass
class BlockageConfig:
    p_b: float = 0.0


@dataclass
class TemperatureConfig:
    t_a_c: float = 25.0


@dataclass
class EnvironmentConfig:
    dust: DustConfig = field(default_factory=DustConfig)
    blockage: BlockageConfig = field(default_factory=BlockageConfig)
    temperature: TemperatureConfig = field(default_factory=TemperatureConfig)


@dataclass
class WifiComparisonConfig:
    enabled: bool = False
    freq_hz: float = 5.0e9
    tx_power_dbm: float = 20.0
    breakpoint_m: float = 5.0
    post_bp_exponent: float = 3.5
    noise_psd_dbm_per_hz: float = -174.0
    bandwidth_hz: float = 1.0e6
    shadowing_std_db: float = 4.0
    blockage_loss_db: float = 15.0


@dataclass
class SimConfig:
    experiment: ExperimentConfig = field(default_factory=ExperimentConfig)
    geometry: GeometryConfig = field(default_factory=GeometryConfig)
    transmitter: TransmitterConfig = field(default_factory=TransmitterConfig)
    receiver: ReceiverConfig = field(default_factory=ReceiverConfig)
    environment: EnvironmentConfig = field(default_factory=EnvironmentConfig)
    wifi_comparison: WifiComparisonConfig = field(default_factory=WifiComparisonConfig)

    def validate(self) -> None:
        if self.experiment.n_realizations <= 0:
            raise ValueError("n_realizations debe ser > 0")
        if self.experiment.n_bits_mc <= 0:
            raise ValueError("n_bits_mc debe ser > 0")
        if not (0.0 < self.experiment.ber_target < 0.5):
            raise ValueError("ber_target debe estar en (0, 0.5)")
        if self.geometry.distance_m <= 0:
            raise ValueError("La distancia TX-RX debe ser > 0")
        if self.transmitter.p_t_25_w <= 0:
            raise ValueError("p_t_25_w debe ser > 0")
        if not (0.0 < self.transmitter.half_angle_deg < 90.0):
            raise ValueError("half_angle_deg debe estar en (0, 90)")
        if self.receiver.area_m2 <= 0:
            raise ValueError("area_m2 debe ser > 0")
        if self.receiver.responsivity_a_per_w <= 0:
            raise ValueError("responsivity_a_per_w debe ser > 0")
        if not (0.0 < self.receiver.filter_transmittance <= 1.0):
            raise ValueError("filter_transmittance debe estar en (0, 1]")
        if self.receiver.refractive_index < 1.0:
            raise ValueError("refractive_index debe ser >= 1.0")
        if not (0.0 < self.receiver.fov_deg <= 90.0):
            raise ValueError("fov_deg debe estar en (0, 90]")
        if self.receiver.i_bg_a < 0:
            raise ValueError("i_bg_a debe ser >= 0")
        if self.receiver.noise_bandwidth_hz <= 0 or self.receiver.r_f_ohm <= 0:
            raise ValueError("noise_bandwidth_hz y r_f_ohm deben ser > 0")
        if self.environment.dust.model not in {"fixed", "lognormal", "beta"}:
            raise ValueError(f"Modelo de polvo no soportado: {self.environment.dust.model}")
        if self.environment.dust.beta_per_m < 0:
            raise ValueError("beta_per_m debe ser >= 0")
        if not (0.0 <= self.environment.blockage.p_b <= 1.0):
            raise ValueError("p_b debe estar en [0, 1]")
        if self.environment.temperature.t_a_c < -50.0:
            raise ValueError("t_a_c fuera de rango físico razonable")

    def to_dict(self) -> dict[str, Any]:
        from dataclasses import asdict
        return asdict(self)


def _deep_merge(base: dict[str, Any], override: dict[str, Any]) -> dict[str, Any]:
    result = deepcopy(base)
    for key, val in override.items():
        if isinstance(val, dict) and isinstance(result.get(key), dict):
            result[key] = _deep_merge(result[key], val)
        else:
            result[key] = deepcopy(val)
    return result


def from_dict(data: dict[str, Any]) -> SimConfig:
    env_raw = data.get("environment", {})
    env = EnvironmentConfig(
        dust=DustConfig(**env_raw.get("dust", {})),
        blockage=BlockageConfig(**env_raw.get("blockage", {})),
        temperature=TemperatureConfig(**env_raw.get("temperature", {})),
    )
    cfg = SimConfig(
        experiment=ExperimentConfig(**data.get("experiment", {})),
        geometry=GeometryConfig(**data.get("geometry", {})),
        transmitter=TransmitterConfig(**data.get("transmitter", {})),
        receiver=ReceiverConfig(**data.get("receiver", {})),
        environment=env,
        wifi_comparison=WifiComparisonConfig(**data.get("wifi_comparison", {})),
    )
    cfg.validate()
    return cfg


def load_config(path: str | Path, base_path: str | Path | None = None) -> SimConfig:
    """Carga un archivo YAML y opcionalmente lo fusiona sobre un YAML base."""
    path = Path(path)
    with path.open("r", encoding="utf-8") as f:
        data = yaml.safe_load(f) or {}

    if base_path is None and "extends" in data:
        base_path = path.parent / data.pop("extends")

    if base_path is not None:
        with Path(base_path).open("r", encoding="utf-8") as f:
            base_data = yaml.safe_load(f) or {}
        data = _deep_merge(base_data, data)
    else:
        data.pop("extends", None)

    return from_dict(data)
