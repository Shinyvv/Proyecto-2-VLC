"""Motor de simulación y ejecución de experimentos VLC."""

from __future__ import annotations

from copy import deepcopy
from functools import lru_cache
from itertools import product
import math
from pathlib import Path
import subprocess
from typing import Any, Callable
import numpy as np
import pandas as pd

from vlc import channel, metrics, receiver
from vlc.comparison import evaluate_wifi
from vlc.config import SimConfig, load_config
from vlc.environment import BlockageProcess, DustProcess, EnvState, TemperatureProcess


class SimulacionCancelada(Exception):
    """Se lanza cuando el callback de progreso de `run` pide detener la ejecución."""


# Callback de progreso: recibe (puntos_completados, puntos_totales); si devuelve False, se cancela.
AlProgresar = Callable[[int, int], "bool | None"]


@lru_cache(maxsize=1)  # una consulta por proceso: evita ~36 ms de subprocess en cada llamada a run()
def _get_git_hash() -> str:
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "--short", "HEAD"],
            stderr=subprocess.DEVNULL,
            text=True,
        )
        return out.strip()
    except Exception:
        return "no-git"


def _apply_override(cfg: SimConfig, key: str, value: Any) -> None:
    if key == "beta_per_m":
        cfg.environment.dust.beta_per_m = float(value)
    elif key == "distance_m":
        cfg.geometry.rx_lateral_offset_m = cfg.geometry.lateral_offset_for_distance(value)
    elif key == "p_b":
        cfg.environment.blockage.p_b = float(value)
    elif key == "t_a_c":
        cfg.environment.temperature.t_a_c = float(value)
    elif key == "fov_deg":
        cfg.receiver.fov_deg = float(value)
    elif key == "i_bg_a":
        cfg.receiver.i_bg_a = float(value)
    elif key == "k_t_per_k":
        cfg.transmitter.k_t_per_k = float(value)
    else:
        raise KeyError(f"Variable de barrido no soportada: {key}")


def run_point(
    cfg: SimConfig,
    rng: np.random.Generator,
    run_mc: bool = False,
    muestras: dict[str, np.ndarray] | None = None,
) -> dict[str, Any]:
    """Ejecuta n_realizations para un punto de configuración y calcula métricas.

    Si se pasa `muestras` (un dict), se rellena con las muestras por realización
    (snr, beta, bloqueada, p_r). No altera el resultado ni el consumo del generador.
    """
    dust_proc = DustProcess()
    block_proc = BlockageProcess()
    temp_proc = TemperatureProcess()

    n_real = cfg.experiment.n_realizations
    snr_samples = np.empty(n_real, dtype=np.float64)
    ber_samples = np.empty(n_real, dtype=np.float64)
    pr_samples = np.empty(n_real, dtype=np.float64)
    beta_samples = np.empty(n_real, dtype=np.float64)
    blocked_samples = np.empty(n_real, dtype=bool)
    tj_samples = np.empty(n_real, dtype=np.float64)

    for i in range(n_real):
        beta_i = dust_proc.sample(cfg, rng)
        blocked_i = block_proc.sample(cfg, rng)
        t_j_i = temp_proc.sample(cfg, rng)
        env_i = EnvState(
            beta=beta_i,
            blocked=blocked_i,
            t_j_c=t_j_i,
            t_a_c=cfg.environment.temperature.t_a_c,
        )
        ch_i = channel.gain(cfg, env_i)
        snr_i = receiver.snr(ch_i, cfg, env_i)
        ber_i = metrics.ber_analytic(snr_i)

        beta_samples[i] = beta_i
        blocked_samples[i] = blocked_i
        tj_samples[i] = t_j_i
        pr_samples[i] = ch_i.P_r
        snr_samples[i] = snr_i
        ber_samples[i] = ber_i

    if muestras is not None:
        muestras.update(
            snr=snr_samples.copy(),
            beta=beta_samples.copy(),
            bloqueada=blocked_samples.copy(),
            p_r=pr_samples.copy(),
        )

    snr_th = metrics.snr_threshold_for_ber(cfg.experiment.ber_target)
    p_out, (out_lo, out_hi) = metrics.outage_probability(snr_samples, snr_th)

    snr_mean_lin = float(np.mean(snr_samples))
    snr_db_mean = 10.0 * math.log10(snr_mean_lin) if snr_mean_lin > 0 else -np.inf

    row: dict[str, Any] = {
        "experiment": cfg.experiment.name,
        "distance_m": float(cfg.geometry.distance_m),
        "lateral_offset_m": float(cfg.geometry.rx_lateral_offset_m),
        "fov_deg": float(cfg.receiver.fov_deg),
        "dust_model": cfg.environment.dust.model,
        "beta_per_m": float(cfg.environment.dust.beta_per_m),
        "beta_sampled_mean": float(np.mean(beta_samples)),
        "p_b": float(cfg.environment.blockage.p_b),
        "blocked_frac": float(np.mean(blocked_samples)),
        "t_a_c": float(cfg.environment.temperature.t_a_c),
        "t_j_c": float(np.mean(tj_samples)),
        "p_r_w_mean": float(np.mean(pr_samples)),
        "snr_lin_mean": snr_mean_lin,
        "snr_db_mean": float(snr_db_mean),
        "ber_mean": float(np.mean(ber_samples)),
        "ber_std": float(np.std(ber_samples)),
        "outage_prob": float(p_out),
        "outage_ci_low": float(out_lo),
        "outage_ci_high": float(out_hi),
    }

    if run_mc:
        # Monte Carlo bit a bit sobre el estado promedio no bloqueado (validación de M5)
        env_nom = EnvState(
            beta=float(np.mean(beta_samples)),
            blocked=False,
            t_j_c=float(np.mean(tj_samples)),
            t_a_c=cfg.environment.temperature.t_a_c,
        )
        ch_nom = channel.gain(cfg, env_nom)
        _, _, sigma2_nom = receiver.noise_variance(ch_nom.P_r, cfg, env_nom.t_a_c)
        ber_mc, n_err, (mc_lo, mc_hi) = metrics.ber_montecarlo(
            p_r_avg=float(ch_nom.P_r),
            sigma2=float(sigma2_nom),
            responsivity=cfg.receiver.responsivity_a_per_w,
            n_bits=cfg.experiment.n_bits_mc,
            rng=rng,
        )
        row["ber_mc"] = float(ber_mc)
        row["mc_errors"] = int(n_err)
        row["ber_mc_ci_low"] = float(mc_lo)
        row["ber_mc_ci_high"] = float(mc_hi)

    if cfg.wifi_comparison.enabled:
        row.update(evaluate_wifi(cfg, rng))

    return row


def run(
    experiment_cfg: SimConfig | str | Path,
    run_mc: bool = False,
    save_csv_path: str | Path | None = None,
    al_progresar: AlProgresar | None = None,
) -> pd.DataFrame:
    """Ejecuta un experimento completo (con barridos si existen) y retorna un DataFrame.

    `al_progresar(completados, total)` se llama tras cada punto; si devuelve False se lanza
    `SimulacionCancelada`. Sin callback, el comportamiento es el de siempre.
    """
    cfg = (
        load_config(experiment_cfg)
        if isinstance(experiment_cfg, (str, Path))
        else deepcopy(experiment_cfg)
    )
    cfg.validate()

    sweep = cfg.experiment.sweep or {}
    keys = list(sweep.keys())
    values_lists = [sweep[k] for k in keys]
    grid = list(product(*values_lists)) if keys else [()]

    ss = np.random.SeedSequence(cfg.experiment.seed)
    child_seeds = ss.spawn(len(grid))
    git_hash = _get_git_hash()

    rows: list[dict[str, Any]] = []
    total = len(grid)
    for completados, (combo, child_ss) in enumerate(zip(grid, child_seeds), start=1):
        point_cfg = deepcopy(cfg)
        for k, v in zip(keys, combo):
            _apply_override(point_cfg, k, v)
        point_cfg.validate()
        rng = np.random.default_rng(child_ss)
        row = run_point(point_cfg, rng, run_mc=run_mc)
        row["seed"] = cfg.experiment.seed
        row["git_hash"] = git_hash
        rows.append(row)
        if al_progresar is not None and al_progresar(completados, total) is False:
            raise SimulacionCancelada(f"Cancelada tras {completados} de {total} puntos")

    df = pd.DataFrame(rows)
    if save_csv_path is not None:
        out_path = Path(save_csv_path)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(out_path, index=False)
    return df


def ejecutar_punto_con_muestras(
    experiment_cfg: SimConfig,
    run_mc: bool = False,
) -> tuple[dict[str, Any], dict[str, np.ndarray]]:
    """Igual que `run(cfg)` para una configuración sin barrido, pero devuelve también las muestras.

    Reproduce la misma siembra que `run` (SeedSequence(seed).spawn(1)[0]), así que la fila
    devuelta coincide con `run(cfg).iloc[0]`.
    """
    cfg = deepcopy(experiment_cfg)
    cfg.validate()
    if cfg.experiment.sweep:
        raise ValueError("ejecutar_punto_con_muestras no admite barridos")
    child_ss = np.random.SeedSequence(cfg.experiment.seed).spawn(1)[0]
    rng = np.random.default_rng(child_ss)
    muestras: dict[str, np.ndarray] = {}
    row = run_point(cfg, rng, run_mc=run_mc, muestras=muestras)
    row["seed"] = cfg.experiment.seed
    row["git_hash"] = _get_git_hash()
    return row, muestras
