"""Generación de figuras para los experimentos E1–E6, validación MC y comparación Wi-Fi."""

from __future__ import annotations

from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd


def _save(fig: plt.Figure, out_dir: Path, name: str) -> Path:
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / name
    fig.savefig(path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    return path


def plot_e1_dust(df: pd.DataFrame, out_dir: Path) -> Path:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4.2))
    ber_plot = np.clip(df["ber_mean"].to_numpy(), 1e-12, 0.5)
    ax1.semilogy(df["beta_per_m"], ber_plot, "o-", label="BER promedio (lognormal)")
    ax1.axhline(1e-3, color="r", linestyle="--", label="Umbral BER = $10^{-3}$")
    ax1.set_xlabel(r"Coeficiente de extinción medio $\beta$ ($\mathrm{m}^{-1}$)")
    ax1.set_ylabel("BER")
    ax1.set_title(r"E1: BER vs. polvo ($d=9$ m, FOV=90°, $\sigma_{\ln}=0.35$)")
    ax1.grid(True, which="both", alpha=0.3)
    ax1.legend()

    ax2.plot(df["beta_per_m"], df["outage_prob"], "s-", color="tab:orange", label="Outage $P(\\mathrm{SNR} < \\gamma_{\\mathrm{th}})$")
    ax2.set_xlabel(r"Coeficiente de extinción medio $\beta$ ($\mathrm{m}^{-1}$)")
    ax2.set_ylabel(r"Probabilidad de interrupción $P_{\mathrm{out}}$")
    ax2.set_ylim(-0.02, 1.05)
    ax2.set_title("E1: Outage vs. polvo ($d=9$ m)")
    ax2.grid(True, alpha=0.3)
    ax2.legend()
    fig.tight_layout()
    return _save(fig, out_dir, "fig_e1_dust.png")


def plot_e2_distance(df: pd.DataFrame, out_dir: Path) -> Path:
    fig, ax = plt.subplots(figsize=(6.5, 4.5))
    for beta_val, sub in df.groupby("beta_per_m"):
        sub = sub.sort_values("distance_m")
        ber_plot = np.clip(sub["ber_mean"].to_numpy(), 1e-12, 0.5)
        ax.semilogy(sub["distance_m"], ber_plot, "o-", label=rf"$\beta = {beta_val:.1f}\ \mathrm{{m}}^{{-1}}$")
    ax.axhline(1e-3, color="r", linestyle="--", label="Umbral BER = $10^{-3}$")
    ax.set_xlabel("Distancia LED–PD $d$ (m)")
    ax.set_ylabel("BER")
    ax.set_title("E2: Reducción de alcance por polvo (FOV=90°)")
    ax.grid(True, which="both", alpha=0.3)
    ax.legend()
    return _save(fig, out_dir, "fig_e2_distance.png")


def plot_e3_blockage(df: pd.DataFrame, out_dir: Path) -> Path:
    fig, ax = plt.subplots(figsize=(6.5, 4.5))
    y = df["outage_prob"].to_numpy()
    yerr = np.vstack([y - df["outage_ci_low"].to_numpy(), df["outage_ci_high"].to_numpy() - y])
    ax.errorbar(df["p_b"], y, yerr=yerr, fmt="o-", capsize=4, label="Outage simulado (IC 95%)")
    ax.plot(df["p_b"], df["p_b"], "k--", alpha=0.6, label=r"Referencia $P_{\mathrm{out}} = p_b$")
    ax.set_xlabel(r"Probabilidad de bloqueo $p_b$")
    ax.set_ylabel(r"Probabilidad de interrupción $P_{\mathrm{out}}$")
    ax.set_title(r"E3: Outage vs. bloqueo ($\beta=0$, $d=4$ m)")
    ax.grid(True, alpha=0.3)
    ax.legend()
    return _save(fig, out_dir, "fig_e3_blockage.png")


def plot_e4_temperature(df: pd.DataFrame, df_sens: pd.DataFrame | None, out_dir: Path) -> Path:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4.2))
    ax1.plot(df["t_a_c"], df["snr_db_mean"], "o-", label=r"Base ($d=4$ m, $\beta=0$, FOV=60°)")
    if df_sens is not None:
        ax1.plot(df_sens["t_a_c"], df_sens["snr_db_mean"], "s--", label=r"Cerca transición ($d=6$ m, $\beta=0.2$, FOV=90°)")
    ax1.set_xlabel(r"Temperatura ambiente $T_a$ (°C)")
    ax1.set_ylabel("SNR promedio (dB)")
    ax1.set_title("E4: Degradación de SNR por temperatura")
    ax1.grid(True, alpha=0.3)
    ax1.legend()

    ber_base = np.clip(df["ber_mean"].to_numpy(), 1e-12, 0.5)
    ax2.semilogy(df["t_a_c"], ber_base, "o-", label=r"Base ($d=4$ m, $\beta=0$, FOV=60°)")
    if df_sens is not None:
        ber_sens = np.clip(df_sens["ber_mean"].to_numpy(), 1e-12, 0.5)
        ax2.semilogy(df_sens["t_a_c"], ber_sens, "s--", label=r"Cerca transición ($d=6$ m, $\beta=0.2$, FOV=90°)")
    ax2.axhline(1e-3, color="r", linestyle="--", label="Umbral BER = $10^{-3}$")
    ax2.set_xlabel(r"Temperatura ambiente $T_a$ (°C)")
    ax2.set_ylabel("BER")
    ax2.set_title("E4: Sensibilidad de BER a la temperatura")
    ax2.grid(True, which="both", alpha=0.3)
    ax2.legend()
    fig.tight_layout()
    return _save(fig, out_dir, "fig_e4_temperature.png")


def plot_e5_heatmap(df: pd.DataFrame, out_dir: Path) -> Path:
    piv = df.pivot(index="beta_per_m", columns="distance_m", values="ber_mean")
    z = np.log10(np.clip(piv.to_numpy(), 1e-12, 0.5))
    fig, ax = plt.subplots(figsize=(7.2, 5.0))
    im = ax.imshow(
        z,
        origin="lower",
        aspect="auto",
        extent=[
            piv.columns.min(),
            piv.columns.max(),
            piv.index.min(),
            piv.index.max(),
        ],
        cmap="viridis_r",
        vmin=-12,
        vmax=-0.3,
    )
    cbar = fig.colorbar(im, ax=ax)
    cbar.set_label(r"$\log_{10}(\mathrm{BER})$")
    cs = ax.contour(
        piv.columns.to_numpy(),
        piv.index.to_numpy(),
        z,
        levels=[-3.0],
        colors=["red"],
        linewidths=2.0,
    )
    ax.clabel(cs, fmt={-3.0: "BER = 1e-3"}, inline=True, fontsize=9)
    ax.set_xlabel("Distancia LED–PD $d$ (m)")
    ax.set_ylabel(r"Coeficiente de extinción $\beta$ ($\mathrm{m}^{-1}$)")
    ax.set_title("E5: Región operativa segura (FOV=90°)")
    return _save(fig, out_dir, "fig_e5_heatmap.png")


def plot_e6_combined(summary_df: pd.DataFrame, out_dir: Path) -> Path:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4.2))
    labels = summary_df["case"].tolist()
    x = np.arange(len(labels))
    ber_vals = np.clip(summary_df["ber_mean"].to_numpy(), 1e-12, 0.5)
    ax1.bar(x, ber_vals, color="tab:blue", alpha=0.85)
    ax1.set_yscale("log")
    ax1.axhline(1e-3, color="r", linestyle="--", label="BER = $10^{-3}$")
    ax1.set_xticks(x)
    ax1.set_xticklabels(labels, rotation=20, ha="right")
    ax1.set_ylabel("BER promedio")
    ax1.set_title("E6: Comparación de BER por factor y combinado")
    ax1.grid(True, axis="y", which="both", alpha=0.3)
    ax1.legend()

    ax2.bar(x, summary_df["outage_prob"], color="tab:orange", alpha=0.85)
    ax2.set_xticks(x)
    ax2.set_xticklabels(labels, rotation=20, ha="right")
    ax2.set_ylabel(r"Probabilidad de interrupción $P_{\mathrm{out}}$")
    ax2.set_ylim(0.0, 1.05)
    ax2.set_title("E6: Outage por factor y combinado")
    ax2.grid(True, axis="y", alpha=0.3)
    fig.tight_layout()
    return _save(fig, out_dir, "fig_e6_combined.png")


def plot_wifi_comparison(df_clean: pd.DataFrame, df_dust: pd.DataFrame, out_dir: Path) -> Path:
    fig, ax = plt.subplots(figsize=(7.0, 4.6))
    ax.semilogy(
        df_clean["distance_m"],
        np.clip(df_clean["ber_mean"].to_numpy(), 1e-12, 0.5),
        "o-",
        label=r"VLC ($\beta=0$, aire limpio)",
    )
    ax.semilogy(
        df_dust["distance_m"],
        np.clip(df_dust["ber_mean"].to_numpy(), 1e-12, 0.5),
        "s-",
        label=r"VLC ($\beta=0.2\ \mathrm{m}^{-1}$, con polvo)",
    )
    ax.semilogy(
        df_clean["distance_m"],
        np.clip(df_clean["wifi_ber_mean"].to_numpy(), 1e-12, 0.5),
        "^--",
        label="Wi-Fi 5 GHz (sin EMI industrial)",
    )
    ax.axhline(1e-3, color="r", linestyle=":", label="Umbral BER = $10^{-3}$")
    ax.set_xlabel("Distancia $d$ (m)")
    ax.set_ylabel("BER promedio")
    ax.set_title("Comparación parcial VLC vs. Wi-Fi 5 GHz (1 Mb/s)\n(Limitación: no modela EMI industrial ni multitrayecto)")
    ax.grid(True, which="both", alpha=0.3)
    ax.legend()
    return _save(fig, out_dir, "fig_wifi_comparison.png")


def plot_mc_validation(df_mc: pd.DataFrame, out_dir: Path) -> Path:
    fig, ax = plt.subplots(figsize=(6.5, 4.5))
    ax.semilogy(df_mc["snr_db_mean"], df_mc["ber_mean"], "-", label="BER semianalítica Q(√SNR)")
    mask = df_mc["mc_errors"] > 0
    sub = df_mc[mask]
    y = sub["ber_mc"].to_numpy()
    yerr = np.vstack([
        np.maximum(0.0, y - sub["ber_mc_ci_low"].to_numpy()),
        np.maximum(0.0, sub["ber_mc_ci_high"].to_numpy() - y),
    ])
    ax.errorbar(sub["snr_db_mean"], y, yerr=yerr, fmt="o", capsize=4, label="Monte Carlo bit a bit (IC 95%)")
    ax.set_xlabel("SNR eléctrica (dB)")
    ax.set_ylabel("BER")
    ax.set_title("Validación de código OOK: BER semianalítica vs. Monte Carlo (AWGN)")
    ax.grid(True, which="both", alpha=0.3)
    ax.legend()
    return _save(fig, out_dir, "fig_mc_validation.png")
