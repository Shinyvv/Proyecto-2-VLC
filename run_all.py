"""Ejecuta todos los experimentos E0-E6, validacion Monte Carlo y comparacion Wi-Fi."""

from __future__ import annotations

from copy import deepcopy
from pathlib import Path
import sys
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

from vlc.config import load_config
from vlc.simulation import run
from vlc import visualization as vis


ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "results" / "data"
FIG_DIR = ROOT / "results" / "figures"


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    FIG_DIR.mkdir(parents=True, exist_ok=True)

    # E0 - E5
    df_e0 = run(ROOT / "config/experiments/e0_baseline.yaml", save_csv_path=DATA_DIR / "e0_baseline.csv")
    df_e1 = run(ROOT / "config/experiments/e1_dust.yaml", save_csv_path=DATA_DIR / "e1_dust.csv")
    df_e2 = run(ROOT / "config/experiments/e2_distance.yaml", save_csv_path=DATA_DIR / "e2_distance.csv")
    df_e3 = run(ROOT / "config/experiments/e3_blockage.yaml", save_csv_path=DATA_DIR / "e3_blockage.csv")
    df_e4 = run(ROOT / "config/experiments/e4_temperature.yaml", save_csv_path=DATA_DIR / "e4_temperature.csv")

    # E4 sensibilidad cerca de la zona de transicion (d=6 m, beta=0.2)
    cfg_e4_sens = load_config(ROOT / "config/experiments/e4_temperature.yaml")
    cfg_e4_sens.geometry.rx_lateral_offset_m = cfg_e4_sens.geometry.lateral_offset_for_distance(6.0)
    cfg_e4_sens.receiver.fov_deg = 90.0
    cfg_e4_sens.environment.dust.beta_per_m = 0.2
    df_e4_sens = run(cfg_e4_sens, save_csv_path=DATA_DIR / "e4_temperature_sensitivity.csv")

    df_e5 = run(ROOT / "config/experiments/e5_dust_distance.yaml", save_csv_path=DATA_DIR / "e5_dust_distance.csv")

    # E6 combinado y desglose por factor a d=6 m, FOV=90 (homogeneo)
    cfg_e6 = load_config(ROOT / "config/experiments/e6_combined.yaml")
    df_e6 = run(cfg_e6, save_csv_path=DATA_DIR / "e6_combined.csv")

    cases = []
    for label, beta, p_b, t_a in [
        ("E0 Ref. (d=4m, FOV=90°)", 0.0, 0.0, 25.0),
        ("Solo Polvo (d=6m)", 0.15, 0.0, 25.0),
        ("Solo Bloqueo (d=6m)", 0.0, 0.10, 25.0),
        ("Solo Temp. (d=6m)", 0.0, 0.0, 65.0),
        ("E6 Combinado (d=6m)", 0.15, 0.10, 65.0),
    ]:
        c = deepcopy(cfg_e6)
        if label.startswith("E0"):
            c.geometry.rx_lateral_offset_m = 0.0
        c.environment.dust.beta_per_m = beta
        c.environment.blockage.p_b = p_b
        c.environment.temperature.t_a_c = t_a
        res = run(c)
        res["case"] = label
        cases.append(res)
    df_e6_summary = pd.concat(cases, ignore_index=True)
    df_e6_summary.to_csv(DATA_DIR / "e6_summary.csv", index=False)

    # Validacion cruzada Monte Carlo bit a bit (AWGN puro con beta fijo, 1M bits)
    cfg_mc = load_config(ROOT / "config/experiments/e1_dust.yaml")
    cfg_mc.environment.dust.model = "fixed"
    cfg_mc.experiment.n_realizations = 1
    cfg_mc.experiment.n_bits_mc = 1_000_000
    cfg_mc.experiment.sweep = {"beta_per_m": [0.005, 0.015, 0.025, 0.035, 0.05, 0.07, 0.10]}
    df_mc = run(cfg_mc, run_mc=True, save_csv_path=DATA_DIR / "mc_validation.csv")

    # Comparacion parcial Wi-Fi 5 GHz (Etapa 6)
    cfg_wifi_clean = load_config(ROOT / "config/experiments/e2_distance.yaml")
    cfg_wifi_clean.wifi_comparison.enabled = True
    cfg_wifi_clean.experiment.sweep = {"distance_m": [4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0]}
    cfg_wifi_clean.environment.dust.beta_per_m = 0.0
    df_wifi_clean = run(cfg_wifi_clean, save_csv_path=DATA_DIR / "wifi_clean.csv")

    cfg_wifi_dust = deepcopy(cfg_wifi_clean)
    cfg_wifi_dust.environment.dust.beta_per_m = 0.2
    df_wifi_dust = run(cfg_wifi_dust, save_csv_path=DATA_DIR / "wifi_dust.csv")

    # Figuras
    vis.plot_e1_dust(df_e1, FIG_DIR)
    vis.plot_e2_distance(df_e2, FIG_DIR)
    vis.plot_e3_blockage(df_e3, FIG_DIR)
    vis.plot_e4_temperature(df_e4, df_e4_sens, FIG_DIR)
    vis.plot_e5_heatmap(df_e5, FIG_DIR)
    vis.plot_e6_combined(df_e6_summary, FIG_DIR)
    vis.plot_wifi_comparison(df_wifi_clean, df_wifi_dust, FIG_DIR)
    vis.plot_mc_validation(df_mc, FIG_DIR)

    print("Experimentos E0-E6, validacion MC y comparacion Wi-Fi completados.")
    print(f"E0 BER={df_e0['ber_mean'].iloc[0]:.3e}, SNR={df_e0['snr_db_mean'].iloc[0]:.2f} dB")
    print(f"E6 BER={df_e6['ber_mean'].iloc[0]:.3e}, Outage={df_e6['outage_prob'].iloc[0]:.3f}")


if __name__ == "__main__":
    main()
