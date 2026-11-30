
from flask import Flask, render_template, jsonify, request
import math

app = Flask(__name__)

# ==========================================
# PARAMETER MODEL HASIL KALIBRASI NOTEBOOK
# ==========================================

BETA_0 = -5.401582466082102
BETA_1 = 3.8389382010219846

POPULASI_2024 = 283487931.0
PENGGUNA_2024 = 206324657.76302594
INDEKS_INFRA_2024 = 0.8763148300623027

CAGR_POPULASI = 0.009122858317015758

MAE = 5197707.829174054
RMSE = 5870446.184657492
R2 = 0.9155773514569403


# ==========================================
# FUNGSI MODEL
# ==========================================

def sigmoid(nilai):
    return 1 / (1 + math.exp(-nilai))


def simulasi(skenario="baseline", tahun_mulai=2025, tahun_akhir=2035):
    if skenario not in ["konservatif", "baseline", "optimistis"]:
        raise ValueError("Skenario tidak valid.")

    if tahun_mulai < 2025 or tahun_akhir > 2035:
        raise ValueError("Rentang simulasi harus 2025 sampai 2035.")

    if tahun_mulai > tahun_akhir:
        raise ValueError("Tahun awal tidak boleh melebihi tahun akhir.")

    hasil = []

    populasi = POPULASI_2024
    pengguna = PENGGUNA_2024

    for tahun in range(2025, tahun_akhir + 1):
        # Proyeksi jumlah penduduk
        populasi *= (1 + CAGR_POPULASI)

        # Perubahan indeks infrastruktur
        langkah = tahun - 2024

        if skenario == "konservatif":
            indeks = max(0, INDEKS_INFRA_2024 - 0.005 * langkah)

        elif skenario == "baseline":
            indeks = INDEKS_INFRA_2024

        else:
            indeks = min(1, INDEKS_INFRA_2024 + 0.01 * langkah)

        # Menghitung laju adopsi
        laju_adopsi = sigmoid(
            BETA_0 + BETA_1 * indeks
        )

        # Menghitung pengguna baru
        pengguna_baru = laju_adopsi * (populasi - pengguna)

        # Memperbarui jumlah pengguna
        pengguna += pengguna_baru

        pengguna = min(max(pengguna, 0), populasi)

        # Menghitung penetrasi
        penetrasi = (pengguna / populasi) * 100

        if tahun >= tahun_mulai:
            hasil.append({
                "tahun": tahun,
                "populasi": round(populasi),
                "pengguna": round(pengguna),
                "pengguna_baru": round(pengguna_baru),
                "indeks_infrastruktur": round(indeks, 4),
                "laju_adopsi": round(laju_adopsi * 100, 4),
                "penetrasi": round(penetrasi, 2)
            })

    return hasil


# ==========================================
# HALAMAN UTAMA
# ==========================================

@app.route("/")
def index():
    return render_template("index.html")


# ==========================================
# API SIMULASI
# ==========================================

@app.route("/api/simulasi")
def api_simulasi():
    skenario = request.args.get("skenario", "baseline")
    tahun_mulai = request.args.get("tahun_mulai", default=2025, type=int)
    tahun_akhir = request.args.get("tahun_akhir", default=2035, type=int)

    try:
        hasil = simulasi(
            skenario,
            tahun_mulai,
            tahun_akhir
        )

        return jsonify({
            "status": "success",
            "skenario": skenario,
            "data": hasil
        })

    except ValueError as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 400


# ==========================================
# API INFORMASI MODEL
# ==========================================

@app.route("/api/model")
def api_model():
    return jsonify({
        "beta_0": BETA_0,
        "beta_1": BETA_1,
        "populasi_2024": POPULASI_2024,
        "pengguna_2024": PENGGUNA_2024,
        "indeks_infrastruktur_2024": INDEKS_INFRA_2024,
        "cagr_populasi": CAGR_POPULASI,
        "mae": MAE,
        "rmse": RMSE,
        "r2": R2
    })


# ==========================================
# LOCAL DEVELOPMENT
# ==========================================

if __name__ == "__main__":
    app.run(debug=True)
