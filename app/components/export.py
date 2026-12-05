"""Exportación de datos (CSV). Las figuras se exportan a PNG con la cámara 📷 de Plotly."""

from __future__ import annotations

import pandas as pd
import streamlit as st

PNG_HINT = "Para guardar cualquier gráfico en PNG (alta resolución), usa el icono 📷 de su barra superior."


def csv_button(df: pd.DataFrame, file_name: str, label: str = "⬇ Datos (CSV)", key: str | None = None) -> None:
    """Descarga un DataFrame como CSV (UTF-8 con BOM para que Excel muestre bien las tildes)."""
    st.download_button(label, data=df.to_csv(index=False).encode("utf-8-sig"), file_name=file_name,
                       mime="text/csv", key=key, help=PNG_HINT)
