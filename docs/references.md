# Referencias Bibliográficas

Listado de referencias utilizadas en el modelamiento del enlace VLC industrial y comparación parcial con Wi-Fi 5 GHz.

| Ref. | Artículo | Enlace | Uso en el proyecto |
| --- | --- | --- | --- |
| R1 | Komine y Nakagawa, *Fundamental analysis for VLC system using LED lights*, IEEE Trans. Consumer Electron. 50(1), 2004 | https://doi.org/10.1109/TCE.2004.1277847 | Modelo base LED Lambertiano y canal LOS |
| R2 | Kahn y Barry, *Wireless Infrared Communications*, Proc. IEEE 85(2), 1997 | https://doi.org/10.1109/5.554222 | Canal IM/DD y ruido shot por luz ambiental dominante |
| R3 | *Enhanced VLC Channel Model for Underground Mining Environments Considering a 3D Dust Particle Distribution Model*, Sensors 22(7):2483, 2022 | https://doi.org/10.3390/s22072483 | Polvo, BER y extinción por Beer-Lambert |
| R4 | *A VLC Channel Model for Underground Mining Environments With Scattering and Shadowing*, IEEE Access 8, 2020 | https://ieeexplore.ieee.org/document/9222015 | Justificación para omitir componente dispersada en enlace corto a 1 Mb/s |
| R5 | *Characteristic Study of VLC and Influence of Coal Dust Particles in Underground Coal Mines*, Electronics 10(8):883, 2021 | https://www.mdpi.com/2079-9292/10/8/883 | Contexto Mie y visibilidad |
| R6 | Schneider et al., *Impact of industrial environments on VLC*, Opt. Express 29, 16087, 2021 | https://pubmed.ncbi.nlm.nih.gov/34154179/ | Efectos industriales, incluido polvo |
| R7 | Tong et al., *Channel Characteristics and Link Adaption for VLC in an Industrial Scenario*, Sensors 23(7):3442, 2023 | https://doi.org/10.3390/s23073442 | Canal industrial con maquinaria |
| R8 | *VLC for Industrial Applications—Challenges and Potentials*, Electronics 9(12):2157, 2020 | https://www.mdpi.com/2079-9292/9/12/2157 | Contexto industrial y discusión cualitativa |
| R9 | Vargas Romero y Linnartz, *Impact of the IR LED temperature on the throughput of OWC links*, Proc. SPIE 12415, 2023 | https://doi.org/10.1117/12.2655048 | Degradación de potencia y eficiencia LED por temperatura |
| R10 | Ahfayd, Tesis Univ. de Huddersfield, 2019 | https://eprints.hud.ac.uk/id/eprint/35200/ | Ancho de banda típico de LED blanco (~3 MHz > 1 Mb/s) |
| R11 | *Channel Characterization and Comparison in Industrial Scenario from Sub-6 GHz to Visible Light Bands for 6G*, Photonics 12(3):257, 2025 | https://www.mdpi.com/2304-6732/12/3/257 | Contexto RF vs. VLC industrial (EMI no modelada) |
| R12 | *Dust-induced signal fluctuation model for FSO*, Technologies 13(7):288, 2025 | https://www.mdpi.com/2227-7080/13/7/288 | Distribución Beta alternativa para polvo estocástico |
| R13 | Nor, *Access point selection in beyond 5G hybrid MmWave/Wi-Fi/Li-Fi network*, Physical Communication 46, 2021 | https://doi.org/10.1016/j.phycom.2021.101299 | Parámetros típicos LOS (FOV 90°, R=0.53 A/W, n=1.5), modelo Wi-Fi 5 GHz (dos pendientes, quiebre 5 m, exp. 3.5) |
| R14 | Tugcu, *Mitigation red-shift effect in multi-color LEDs-based VLC with signal-dependent noise*, Physical Communication 69, 2025 | https://doi.org/10.1016/j.phycom.2025.102601 | Orden de magnitud térmico k_T (~0.0025–0.0057 K⁻¹) |
| R15 | Wu, Safari y Haas, *Access point selection for hybrid Li-Fi and Wi-Fi networks*, IEEE Trans. Commun. 65(12), 2017 | https://doi.org/10.1109/TCOMM.2017.2740211 | Fuente original de las ecuaciones de R13 |
| R16 | Perahia y Stacey, *Next Generation Wireless LANs: 802.11n and 802.11ac*, Cambridge Univ. Press (ref. [31] de R13) | — | Modelo indoor 5 GHz; Nor (2021) no reporta el valor numérico de shadowing, por lo que se adopta `4.0 dB` **[S]** como valor típico dentro del rango indoor (3–5 dB) |
