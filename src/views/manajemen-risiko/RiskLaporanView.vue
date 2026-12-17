<template>
  <div class="container-fluid py-3 px-3 px-md-4 main-bg">
    <!-- Toolbar (Hidden saat cetak) -->
    <div class="card border-0 shadow-sm rounded-4 mb-3 no-print">
      <div class="card-body p-3 px-4 d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
        <div>
          <h4 class="fw-bold text-slate-800 mb-1 d-flex align-items-center gap-2 page-title">
            <i class="fas fa-file-invoice text-primary"></i> Laporan Profil Risiko Rumah Sakit
          </h4>
          <p class="text-slate-500 mb-0 small">
            Dokumen formal siap cetak (A4 Landscape) untuk kebutuhan akreditasi STARKES PMKP / KARS dan Rapat Tinjauan Manajemen.
          </p>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <select
            v-model="selectedPeriode"
            @change="fetchData"
            class="form-select form-select-sm shadow-sm"
            style="min-width: 195px; width: auto;"
          >
            <option value="">Semua Periode</option>
            <option v-for="p in periodes" :key="p.id_periode" :value="p.id_periode">
              {{ p.nama_periode }} ({{ p.tahun }})
            </option>
          </select>

          <v-select
            v-model="selectedUnit"
            :options="departemens"
            :reduce="u => u.dep_id"
            label="nama"
            placeholder="Seluruh Unit Kerja (RS)"
            class="v-select-custom v-select-filter shadow-sm"
            style="min-width: 220px;"
            @update:modelValue="fetchData"
          >
            <template #no-options>
              <div class="text-muted small p-2 text-center">Unit tidak ditemukan</div>
            </template>
          </v-select>

          <button @click="printReport" class="btn btn-sm btn-primary shadow-sm px-3 py-1.5 fw-semibold d-flex align-items-center gap-1.5">
            <i class="fas fa-print"></i>
            <span>Cetak Dokumen (A4 Landscape)</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Paper Preview Sheet (Standar Cetak Akreditasi A4 Landscape) -->
    <div class="paper-sheet shadow-sm p-4 p-md-5 mx-auto bg-white">
      <!-- Kop Surat Resmi -->
      <div class="kop-header pb-3 mb-3">
        <div class="d-flex align-items-center justify-content-between gap-3">
          <div class="kop-logo-wrap flex-shrink-0">
            <img :src="logoRs" alt="Logo RSIA Aisyiyah Pekajangan" class="kop-logo" />
          </div>
          <div class="text-center flex-grow-1">
            <div class="kop-instansi">RUMAH SAKIT IBU DAN ANAK AISYIYAH PEKAJANGAN</div>
            <div class="kop-alamat">Jl. Raya Pekajangan No. 610, Kedungwuni, Kab. Pekalongan, Jawa Tengah • Telp. (0285) 785909</div>
            <div class="kop-judul mt-2">
              DAFTAR RISIKO RUMAH SAKIT (RISK REGISTER) TAHUN {{ activePeriodeYear }}
            </div>
            <div class="kop-subjudul mt-1">
              <span>Unit Kerja: <strong>{{ selectedUnitName || 'Seluruh Unit Kerja Rumah Sakit' }}</strong></span>
              <span class="mx-2">•</span>
              <span>Tanggal Cetak: <strong>{{ currentDateFormatted }}</strong></span>
            </div>
          </div>
          <div class="kop-logo-wrap flex-shrink-0 d-none d-sm-block"></div>
        </div>
      </div>

      <!-- Ringkasan Statistik -->
      <div class="summary-grid mb-3">
        <div class="summary-box summary-total">
          <div class="summary-label">Total Teridentifikasi</div>
          <div class="summary-value text-slate-800">{{ items.length }}</div>
        </div>
        <div class="summary-box summary-ekstrem">
          <div class="summary-label text-danger">Ekstrem (15 – 25)</div>
          <div class="summary-value text-danger">{{ countLevel('ekstrem') }}</div>
        </div>
        <div class="summary-box summary-tinggi">
          <div class="summary-label text-amber">Tinggi (8 – 12)</div>
          <div class="summary-value text-amber">{{ countLevel('tinggi') }}</div>
        </div>
        <div class="summary-box summary-sedang">
          <div class="summary-label text-success">Sedang (4 – 6)</div>
          <div class="summary-value text-success">{{ countLevel('sedang') }}</div>
        </div>
        <div class="summary-box summary-rendah">
          <div class="summary-label text-info-dark">Rendah (1 – 3)</div>
          <div class="summary-value text-info-dark">{{ countLevel('rendah') }}</div>
        </div>
      </div>

      <!-- Tabel Dokumen -->
      <table class="table table-bordered report-table mb-4">
        <thead>
          <tr class="print-thead-spacer">
            <td colspan="12"></td>
          </tr>
          <tr class="text-center">
            <th rowspan="2" style="width: 28px;">NO</th>
            <th rowspan="2" style="width: 105px;">UNIT / RUANG</th>
            <th rowspan="2" style="width: 26%;">PROSES KERJA &amp; IDENTIFIKASI RISIKO</th>
            <th rowspan="2" style="width: 96px;">KLASIFIKASI</th>
            <th colspan="3" class="th-inheren">RISIKO AWAL</th>
            <th rowspan="2" style="width: 28%;">REKOMENDASI PENGENDALIAN &amp; MITIGASI</th>
            <th colspan="3" class="th-residual">RISIKO SISA</th>
            <th rowspan="2" style="width: 115px;">PEMILIK RISIKO</th>
          </tr>
          <tr class="text-center">
            <th class="th-inheren" style="width: 24px;">D</th>
            <th class="th-inheren" style="width: 24px;">F</th>
            <th class="th-inheren" style="width: 34px;">R</th>
            <th class="th-residual" style="width: 24px;">D</th>
            <th class="th-residual" style="width: 24px;">F</th>
            <th class="th-residual" style="width: 34px;">R</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="isLoading">
            <td colspan="12" class="text-center py-4 text-muted">Memuat data laporan risiko...</td>
          </tr>
          <tr v-else-if="!items.length">
            <td colspan="12" class="text-center py-4 text-muted">Tidak ada data risiko untuk dicetak pada filter ini.</td>
          </tr>
          <tr v-for="(item, idx) in items" :key="item.id_risiko">
            <td class="text-center fw-semibold text-muted">{{ idx + 1 }}</td>
            <td class="fw-bold text-slate-800 cell-top">
              {{ item.departemen?.nama || item.kd_departemen }}
            </td>
            <td class="cell-top">
              <div class="fw-bold text-dark lh-sm mb-1">{{ item.proses_kerja }}</div>
              <div class="text-slate-700 lh-sm">{{ item.identifikasi_risiko }}</div>
              <div v-if="item.sasaran" class="text-muted mt-1" style="font-size: 0.68rem;">
                <em>Sasaran: {{ item.sasaran }}</em>
              </div>
            </td>
            <td class="cell-top">
              <div class="fw-semibold text-slate-800 lh-sm">{{ item.klasifikasi?.nama_klasifikasi }}</div>
              <div v-if="item.ruang_lingkup?.nama_ruang_lingkup" class="text-muted mt-0.5" style="font-size: 0.66rem;">
                {{ item.ruang_lingkup.nama_ruang_lingkup }}
              </div>
            </td>
            <!-- Inheren -->
            <td class="text-center font-monospace">{{ item.dampak_awal }}</td>
            <td class="text-center font-monospace">{{ item.frekuensi_awal }}</td>
            <td class="text-center">
              <span class="score-chip font-monospace" :class="getScoreChipClass(item.level_awal)">
                {{ item.skor_awal }}
              </span>
            </td>
            <!-- Pengendalian (Lengkap 6 Strategi) -->
            <td class="cell-top">
              <ul class="rekom-list mb-0">
                <li v-if="item.rekom_avoid"><strong>Avoid:</strong> {{ item.rekom_avoid }}</li>
                <li v-if="item.rekom_mitigasi"><strong>Mitigasi:</strong> {{ item.rekom_mitigasi }}</li>
                <li v-if="item.rekom_segregasi"><strong>Segregasi:</strong> {{ item.rekom_segregasi }}</li>
                <li v-if="item.rekom_administrasi"><strong>Administrasi:</strong> {{ item.rekom_administrasi }}</li>
                <li v-if="item.rekom_retensi"><strong>Retensi:</strong> {{ item.rekom_retensi }}</li>
                <li v-if="item.rekom_transfer"><strong>Transfer:</strong> {{ item.rekom_transfer }}</li>
              </ul>
            </td>
            <!-- Residual -->
            <td class="text-center font-monospace text-muted">{{ item.dampak_sisa ?? '-' }}</td>
            <td class="text-center font-monospace text-muted">{{ item.frekuensi_sisa ?? '-' }}</td>
            <td class="text-center">
              <span v-if="item.skor_sisa != null && item.level_sisa" class="score-chip font-monospace" :class="getScoreChipClass(item.level_sisa)">
                {{ item.skor_sisa }}
              </span>
              <span v-else class="text-muted">-</span>
            </td>
            <td class="cell-top">
              <div class="fw-semibold text-dark lh-sm">{{ item.risk_owner?.nama || '-' }}</div>
              <div v-if="item.tgl_tinjauan" class="text-muted mt-1" style="font-size: 0.66rem;">
                Tinjau: {{ formatDateDisplay(item.tgl_tinjauan) }}
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Keterangan Legenda Singkat -->
      <div class="legend-strip mb-4">
        <span class="fw-semibold text-slate-700 me-2">Keterangan Skor (R = D × F):</span>
        <span class="legend-item"><span class="score-chip chip-ekstrem">15–25</span> Ekstrem</span>
        <span class="legend-item"><span class="score-chip chip-tinggi">8–12</span> Tinggi</span>
        <span class="legend-item"><span class="score-chip chip-sedang">4–6</span> Sedang</span>
        <span class="legend-item"><span class="score-chip chip-rendah">1–3</span> Rendah</span>
      </div>

      <!-- Lembar Pengesahan Tanda Tangan -->
      <div class="signature-section row pt-2 text-center">
        <div class="col-5">
          <div>Mengetahui,</div>
          <div class="fw-bold">Ketua Komite Mutu</div>
          <div class="sig-space"></div>
          <div class="fw-bold text-decoration-underline">( .................................................. )</div>
          <div class="small text-muted">NIP. ....................................</div>
        </div>
        <div class="col-2"></div>
        <div class="col-5">
          <div>Pekalongan, {{ currentDateFormatted }}</div>
          <div class="fw-bold">Direktur RSIA Aisyiyah Pekajangan</div>
          <div class="sig-space"></div>
          <div class="fw-bold text-decoration-underline">( {{ direkturNama }} )</div>
          <div class="small text-muted">Direktur RS</div>
        </div>
      </div>

      <!-- Print Footer -->
      <div class="doc-footer mt-4 pt-2 border-top d-flex justify-content-between text-muted">
        <span>Dokumen Resmi Sistem Manajemen Risiko — RSIA Aisyiyah Pekajangan</span>
        <span>Dicetak: {{ currentDateFormatted }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import manajemenRisikoService from '../../services/manajemenRisikoService'
import logoRs from '../../assets/logo.png'

const isLoading = ref(false)
const items = ref([])
const periodes = ref([])
const departemens = ref([])
const selectedPeriode = ref('')
const selectedUnit = ref('')
const direkturNama = ref('dr. Widjdan Kadir')

const activePeriodeYear = computed(() => {
  if (selectedPeriode.value) {
    const p = periodes.value.find(x => x.id_periode === selectedPeriode.value)
    if (p?.tahun) return p.tahun
  }
  const active = periodes.value.find(p => p.status === 'aktif') || periodes.value[0]
  return active?.tahun || new Date().getFullYear()
})

const selectedUnitName = computed(() => {
  if (!selectedUnit.value) return ''
  const u = departemens.value.find(d => d.dep_id === selectedUnit.value)
  return u ? u.nama : selectedUnit.value
})

const currentDateFormatted = computed(() => {
  return new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })
})

const formatDateDisplay = (val) => {
  if (!val) return '-'
  const str = String(val)
  const d = /^\d{4}-\d{2}-\d{2}$/.test(str) ? new Date(...str.split('-').map((n, i) => i === 1 ? Number(n) - 1 : Number(n))) : new Date(str)
  if (Number.isNaN(d.getTime())) return str.substring(0, 10)
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

const countLevel = (lvl) => {
  return items.value.filter(i => i.level_awal === lvl).length
}

const getScoreChipClass = (lvl) => {
  const map = {
    ekstrem: 'chip-ekstrem',
    tinggi: 'chip-tinggi',
    sedang: 'chip-sedang',
    rendah: 'chip-rendah'
  }
  return map[lvl] || ''
}

const fetchData = async () => {
  isLoading.value = true
  try {
    const params = {
      id_periode: selectedPeriode.value || undefined,
      kd_departemen: selectedUnit.value || undefined
    }
    const res = await manajemenRisikoService.getAll(params)
    if (res.data?.success) {
      items.value = res.data.data || []
    }
  } catch (err) {
    console.error('Failed to load report data', err)
  } finally {
    isLoading.value = false
  }
}

const fetchMetadata = async () => {
  try {
    const res = await manajemenRisikoService.getMeta()
    if (res.data?.success) {
      periodes.value = res.data.data.periodes || []
      departemens.value = res.data.data.departemens || []
      const active = periodes.value.find(p => p.status === 'aktif') || periodes.value[0]
      if (active && !selectedPeriode.value) {
        selectedPeriode.value = active.id_periode
      }
      if (res.data.data.direktur?.nama) {
        direkturNama.value = res.data.data.direktur.nama
      }
    }
  } catch (err) {
    console.error('Failed to load metadata', err)
  }
}

const printReport = () => {
  window.print()
}

onMounted(async () => {
  await fetchMetadata()
  await fetchData()
})
</script>

<style scoped>
.main-bg {
  background-color: #f1f5f9;
  min-height: calc(100vh - 60px);
}

.paper-sheet {
  max-width: 1240px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  color: #0f172a;
}

/* Kop Surat */
.kop-header {
  border-bottom: 3px double #1e293b;
}
.kop-logo-wrap {
  width: 68px;
}
.kop-logo {
  width: 62px;
  height: 62px;
  object-fit: contain;
}
.kop-instansi {
  font-size: 1.05rem;
  font-weight: 800;
  letter-spacing: 0.03em;
  color: #0f172a;
}
.kop-alamat {
  font-size: 0.76rem;
  color: #475569;
}
.kop-judul {
  font-size: 0.92rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: #0f172a;
}
.kop-subjudul {
  font-size: 0.75rem;
  color: #475569;
}

/* Summary Strip */
.summary-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
}
.summary-box {
  border: 1px solid #cbd5e1;
  border-left-width: 4px;
  border-radius: 6px;
  padding: 7px 10px;
  background-color: #ffffff;
  text-align: center;
}
.summary-total { border-left-color: #334155; }
.summary-ekstrem { border-left-color: #dc2626; background-color: #fef2f2; }
.summary-tinggi { border-left-color: #d97706; background-color: #fffbeb; }
.summary-sedang { border-left-color: #16a34a; background-color: #f0fdf4; }
.summary-rendah { border-left-color: #0284c7; background-color: #f0f9ff; }
.summary-label {
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.summary-value {
  font-size: 1.05rem;
  font-weight: 800;
  line-height: 1.25;
}
.text-amber { color: #b45309; }
.text-info-dark { color: #0369a1; }

/* Report Table */
.report-table {
  font-size: 0.73rem;
  border-color: #94a3b8 !important;
  width: 100%;
  border-collapse: collapse;
}
.report-table thead th {
  background-color: #f1f5f9 !important;
  color: #0f172a;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  padding: 6px 6px;
  vertical-align: middle;
  border-color: #94a3b8 !important;
}
.report-table thead th.th-inheren {
  background-color: #fee2e2 !important;
  color: #991b1b;
}
.report-table thead th.th-residual {
  background-color: #dcfce7 !important;
  color: #166534;
}
.report-table tbody td {
  padding: 6px 7px;
  vertical-align: middle;
  border-color: #cbd5e1 !important;
}
.report-table tbody td.cell-top {
  vertical-align: top;
}
.rekom-list {
  padding-left: 14px;
  margin: 0;
  line-height: 1.4;
}
.rekom-list li {
  margin-bottom: 2px;
}
.rekom-list li:last-child {
  margin-bottom: 0;
}

/* Print-only spacer inside thead so Page 2+ never touches top edge */
.print-thead-spacer {
  display: none;
}
.report-table thead tr.print-thead-spacer td {
  background: #ffffff !important;
  background-color: #ffffff !important;
  border: 0 !important;
  border-bottom: 1px solid #94a3b8 !important;
  box-shadow: none !important;
  padding: 0 !important;
}

/* Score Chip */
.score-chip {
  display: inline-block;
  min-width: 26px;
  padding: 2px 6px;
  border-radius: 5px;
  font-weight: 800;
  font-size: 0.72rem;
  text-align: center;
}
.chip-ekstrem { background-color: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; }
.chip-tinggi { background-color: #fef3c7; color: #b45309; border: 1px solid #fcd34d; }
.chip-sedang { background-color: #dcfce7; color: #15803d; border: 1px solid #86efac; }
.chip-rendah { background-color: #e0f2fe; color: #0369a1; border: 1px solid #7dd3fc; }

/* Legend */
.legend-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 0.72rem;
  padding: 6px 10px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
}
.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* Signature */
.signature-section {
  font-size: 0.8rem;
  break-inside: avoid;
  page-break-inside: avoid;
}
.sig-space {
  height: 58px;
}
.doc-footer {
  font-size: 0.68rem;
}

.v-select-filter :deep(.vs__dropdown-toggle) {
  border-radius: 0.375rem;
  border-color: #cbd5e1;
  padding: 0 0.35rem;
  min-height: 31px;
  background-color: #ffffff;
}
.v-select-filter :deep(.vs__selected) {
  font-size: 0.8125rem;
  margin: 2px 2px 0 0;
  padding: 0;
  color: #1e293b;
}
.v-select-filter :deep(.vs__search) {
  font-size: 0.8125rem;
  margin: 2px 0 0 0;
  padding: 0;
}
.v-select-filter :deep(.vs__dropdown-menu) {
  z-index: 1050 !important;
  font-size: 0.82rem;
  border-radius: 8px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e2e8f0;
}
</style>

<style>
@media print {
  @page {
    size: A4 landscape;
    margin: 12mm 14mm;
  }
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    box-sizing: border-box !important;
  }
  .no-print,
  header,
  nav,
  .sidebar,
  .sidebar-backdrop,
  .navbar {
    display: none !important;
  }
  html, body, .main-bg, .main-content, #app {
    background: #ffffff !important;
    padding: 0 !important;
    margin: 0 !important;
    width: 100% !important;
  }
  .paper-sheet {
    max-width: 100% !important;
    width: 100% !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    padding: 6mm 8mm !important;
    margin: 0 !important;
  }
  .report-table thead {
    display: table-header-group;
  }
  .print-thead-spacer {
    display: table-row !important;
  }
  .report-table thead tr.print-thead-spacer td {
    height: 8mm !important;
    padding: 0 !important;
    border: 0 !important;
    border-bottom: 1px solid #94a3b8 !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    box-shadow: none !important;
  }
  .summary-grid {
    margin-bottom: 2px !important;
  }
  .report-table tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .signature-section {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
</style>
