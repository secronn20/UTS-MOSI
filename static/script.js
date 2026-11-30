
let usersChart = null;
let scenarioChart = null;
let currentData = [];

const formatJuta = (value) => {
    return (value / 1000000).toLocaleString("id-ID", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " Juta";
};

const formatAngka = (value) => {
    return Number(value).toLocaleString("id-ID");
};

const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
        intersect: false,
        mode: "index"
    },
    plugins: {
        legend: {
            labels: {
                color: "#aab8ce",
                usePointStyle: true,
                boxWidth: 8,
                padding: 18,
                font: {
                    family: "Inter",
                    size: 10
                }
            }
        },
        tooltip: {
            backgroundColor: "#172338",
            titleColor: "#ffffff",
            bodyColor: "#dce8fa",
            borderColor: "#344967",
            borderWidth: 1,
            padding: 12
        }
    },
    scales: {
        x: {
            grid: {
                color: "rgba(130,150,180,0.08)"
            },
            ticks: {
                color: "#8998b1"
            }
        },
        y: {
            grid: {
                color: "rgba(130,150,180,0.08)"
            },
            ticks: {
                color: "#8998b1"
            }
        }
    }
};


// =======================================
// MEMUAT INFORMASI MODEL
// =======================================

async function loadModel() {
    try {
        const response = await fetch("/api/model");
        const model = await response.json();

        document.getElementById("stat-users").textContent =
            formatJuta(model.pengguna_2024);

        document.getElementById("stat-population").textContent =
            formatJuta(model.populasi_2024);

        document.getElementById("stat-infra").textContent =
            Number(model.indeks_infrastruktur_2024).toFixed(4);

        document.getElementById("stat-r2").textContent =
            Number(model.r2).toLocaleString("id-ID", {
                minimumFractionDigits: 4,
                maximumFractionDigits: 4
            });

    } catch (error) {
        console.error("Gagal memuat informasi model:", error);
    }
}


// =======================================
// MENGAMBIL DATA SIMULASI DARI FLASK
// =======================================

async function getSimulation(skenario) {
    const response = await fetch(
        `/api/simulasi?skenario=${skenario}&tahun_mulai=2025&tahun_akhir=2035`
    );

    const result = await response.json();

    if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Simulasi gagal.");
    }

    return result.data;
}


// =======================================
// MENAMPILKAN HASIL SATU SKENARIO
// =======================================

function updateResult(data, skenario) {
    if (!data || data.length === 0) return;

    currentData = data;

    const terakhir = data[data.length - 1];

    document.getElementById("result-users").textContent =
        formatJuta(terakhir.pengguna);

    document.getElementById("result-penetration").textContent =
        terakhir.penetrasi.toFixed(2).replace(".", ",") + "%";

    const namaSkenario = {
        konservatif: "Konservatif",
        baseline: "Baseline",
        optimistis: "Optimistis"
    };

    document.getElementById("result-subtitle").textContent =
        `Skenario ${namaSkenario[skenario]} · ${data[0].tahun}–${terakhir.tahun}`;

    const labels = data.map(item => item.tahun);
    const pengguna = data.map(item => item.pengguna / 1000000);

    const canvas = document.getElementById("usersChart");

    if (usersChart) {
        usersChart.destroy();
    }

    usersChart = new Chart(canvas, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: "Pengguna Internet (Juta)",
                data: pengguna,
                borderColor: "#5795ff",
                backgroundColor: "rgba(87,149,255,0.12)",
                fill: true,
                tension: 0.35,
                pointRadius: 4,
                pointBackgroundColor: "#5795ff",
                borderWidth: 2
            }]
        },
        options: {
            ...chartOptions,
            scales: {
                ...chartOptions.scales,
                y: {
                    ...chartOptions.scales.y,
                    title: {
                        display: true,
                        text: "Juta orang",
                        color: "#8998b1"
                    }
                }
            }
        }
    });

    renderTable(data);
}


// =======================================
// MENAMPILKAN TABEL
// =======================================

function renderTable(data) {
    const tbody = document.getElementById("result-table");

    tbody.innerHTML = data.map(item => `
        <tr>
            <td>${item.tahun}</td>
            <td>${formatAngka(item.populasi)}</td>
            <td>${formatAngka(item.pengguna)}</td>
            <td>${item.penetrasi.toFixed(2)}%</td>
            <td>${item.indeks_infrastruktur.toFixed(4)}</td>
            <td>${item.laju_adopsi.toFixed(4)}%</td>
        </tr>
    `).join("");
}


// =======================================
// GRAFIK PERBANDINGAN TIGA SKENARIO
// =======================================

async function loadScenarioComparison() {
    try {
        const [konservatif, baseline, optimistis] =
            await Promise.all([
                getSimulation("konservatif"),
                getSimulation("baseline"),
                getSimulation("optimistis")
            ]);

        const labels = baseline.map(item => item.tahun);

        if (scenarioChart) {
            scenarioChart.destroy();
        }

        scenarioChart = new Chart(
            document.getElementById("scenarioChart"),
            {
                type: "line",
                data: {
                    labels,
                    datasets: [
                        {
                            label: "Konservatif",
                            data: konservatif.map(item => item.penetrasi),
                            borderColor: "#f5ad62",
                            backgroundColor: "transparent",
                            tension: 0.35,
                            borderWidth: 2
                        },
                        {
                            label: "Baseline",
                            data: baseline.map(item => item.penetrasi),
                            borderColor: "#5795ff",
                            backgroundColor: "transparent",
                            tension: 0.35,
                            borderWidth: 2
                        },
                        {
                            label: "Optimistis",
                            data: optimistis.map(item => item.penetrasi),
                            borderColor: "#36d6a0",
                            backgroundColor: "transparent",
                            tension: 0.35,
                            borderWidth: 2
                        }
                    ]
                },
                options: {
                    ...chartOptions,
                    scales: {
                        ...chartOptions.scales,
                        y: {
                            ...chartOptions.scales.y,
                            title: {
                                display: true,
                                text: "Penetrasi (%)",
                                color: "#8998b1"
                            }
                        }
                    }
                }
            }
        );

    } catch (error) {
        console.error("Gagal memuat grafik perbandingan:", error);
    }
}


// =======================================
// MENJALANKAN SIMULASI DARI FORM
// =======================================

async function runSimulation() {
    const button = document.getElementById("run-simulation");
    const message = document.getElementById("simulation-message");

    const skenario = document.getElementById("scenario").value;
    const tahunMulai = Number(
        document.getElementById("start-year").value
    );
    const tahunAkhir = Number(
        document.getElementById("end-year").value
    );

    if (tahunMulai > tahunAkhir) {
        message.textContent = "Tahun awal harus lebih kecil dari tahun akhir.";
        message.style.color = "#ff8585";
        return;
    }

    button.disabled = true;
    button.textContent = "Memproses simulasi...";
    message.textContent = "";

    try {
        const response = await fetch(
            `/api/simulasi?skenario=${skenario}&tahun_mulai=${tahunMulai}&tahun_akhir=${tahunAkhir}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Simulasi gagal.");
        }

        updateResult(result.data, skenario);

        message.textContent = "Simulasi berhasil dijalankan.";
        message.style.color = "#36d6a0";

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "#ff8585";

    } finally {
        button.disabled = false;
        button.innerHTML = 'Jalankan Simulasi <span>→</span>';
    }
}


// =======================================
// DOWNLOAD HASIL SIMULASI KE CSV
// =======================================

function downloadCSV() {
    if (!currentData.length) {
        alert("Jalankan simulasi terlebih dahulu.");
        return;
    }

    const headers = [
        "Tahun",
        "Jumlah Penduduk",
        "Jumlah Pengguna Internet",
        "Pengguna Baru",
        "Indeks Infrastruktur",
        "Laju Adopsi (%)",
        "Penetrasi (%)"
    ];

    const rows = currentData.map(item => [
        item.tahun,
        item.populasi,
        item.pengguna,
        item.pengguna_baru,
        item.indeks_infrastruktur,
        item.laju_adopsi,
        item.penetrasi
    ]);

    const csv = [
        headers.join(","),
        ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "hasil_simulasi_internet.csv";
    link.click();

    URL.revokeObjectURL(url);
}


// =======================================
// EVENT LISTENERS DAN INISIALISASI
// =======================================

document
    .getElementById("run-simulation")
    .addEventListener("click", runSimulation);

document
    .getElementById("download-csv")
    .addEventListener("click", downloadCSV);

// Inisialisasi dashboard
async function initializeDashboard() {
    await loadModel();
    await loadScenarioComparison();

    // Tampilan awal menggunakan skenario baseline
    const data = await getSimulation("baseline");
    updateResult(data, "baseline");
}

initializeDashboard();
