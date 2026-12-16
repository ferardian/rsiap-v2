<template>
  <div class="container-fluid py-3 px-3 px-md-4 main-bg">
    <!-- Header Section -->
    <div class="card border-0 shadow-sm rounded-4 mb-3 overflow-hidden">
      <div class="card-body p-3 p-md-4 header-gradient d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div class="d-flex align-items-center gap-3">
          <div class="header-icon rounded-3 bg-primary-subtle text-primary d-flex align-items-center justify-content-center flex-shrink-0">
            <i class="fas fa-book-medical fa-lg"></i>
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <h4 class="fw-bold text-slate-800 mb-0 page-title">Master Klasifikasi &amp; Kamus Risiko</h4>
              <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2.5 py-1 fs-9 fw-semibold">
                Referensi Master Excel 2027
              </span>
            </div>
            <p class="text-slate-500 mb-0 small mt-1">
              Kamus kerja lengkap Daftar Risiko RS: 11 Klasifikasi, 6 Ruang Lingkup, Skala Dampak Klinis/Non-Klinis, Probabilitas, 6 Strategi Pengendalian, dan Glosarium Istilah.
            </p>
          </div>
        </div>

        <!-- Quick Search -->
        <div style="min-width: 260px; max-width: 340px;" class="w-100 w-md-auto">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-white border-end-0 text-muted">
              <i class="fas fa-search"></i>
            </span>
            <input
              v-model="searchQuery"
              type="text"
              class="form-control border-start-0"
              placeholder="Cari istilah, klasifikasi, atau skala..."
            />
            <button v-if="searchQuery" type="button" class="btn btn-outline-secondary" @click="searchQuery = ''">
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>
      </div>

      <!-- Modern Pill Tabs -->
      <div class="card-footer bg-white border-top px-3 px-md-4 py-2.5 d-flex flex-wrap align-items-center gap-2">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="kamus-pill-btn d-inline-flex align-items-center gap-2 text-nowrap"
          :class="{ 'is-active': activeTab === tab.key }"
          @click="activeTab = tab.key"
        >
          <i :class="['fas', tab.icon]"></i>
          <span>{{ tab.label }}</span>
          <span v-if="tab.count" class="kamus-pill-badge font-monospace">{{ tab.count }}</span>
        </button>
      </div>
    </div>

    <!-- ==================== SECTION 1: KLASIFIKASI & RUANG LINGKUP ==================== -->
    <div v-if="showSection('klasifikasi')" class="row g-3 mb-3">
      <!-- 11 Klasifikasi Risiko -->
      <div class="col-12 col-xl-8">
        <div class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-header bg-white py-3 px-4 border-bottom d-flex align-items-center justify-content-between">
            <div>
              <h6 class="fw-bold text-slate-800 mb-0">
                <i class="fas fa-layer-group text-primary me-2"></i>11 Klasifikasi Risiko Rumah Sakit
              </h6>
              <div class="text-muted fs-9 mt-0.5">Termasuk rincian sub-cakupan Kesehatan Staff &amp; Kekerasan Staff pada klasifikasi SDM</div>
            </div>
            <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 fs-9 fw-semibold">
              {{ filteredKlasifikasis.length }} Item
            </span>
          </div>
          <div class="card-body p-0">
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0 kamus-table">
                <thead class="table-light">
                  <tr>
                    <th style="width: 44px;" class="text-center ps-3">No</th>
                    <th style="width: 78px;">Kode</th>
                    <th style="width: 210px;">Nama Klasifikasi</th>
                    <th class="pe-4">Definisi &amp; Ruang Lingkup Bahaya</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(k, idx) in filteredKlasifikasis" :key="k.id_klasifikasi">
                    <td class="text-center fw-semibold text-muted ps-3">{{ k.urutan || idx + 1 }}</td>
                    <td>
                      <span class="badge bg-slate-100 text-slate-800 border font-monospace">{{ k.kode }}</span>
                    </td>
                    <td class="fw-bold text-slate-800">{{ k.nama_klasifikasi }}</td>
                    <td class="small text-slate-600 pe-4">
                      <div>{{ k.deskripsi }}</div>
                      <!-- Sub-cakupan SDM sesuai Excel KAMUS R14-R15 -->
                      <div v-if="k.kode === 'SDM'" class="mt-2 d-flex flex-column gap-1.5">
                        <div class="sub-def-box">
                          <span class="badge bg-info-subtle text-info-emphasis border border-info-subtle me-1.5 fs-9">KESEHATAN STAFF</span>
                          <span>Potensi terjadinya gangguan kesehatan, penyakit, atau cedera fisik maupun mental yang dihadapi oleh seorang pekerja akibat paparan bahaya di lingkungan atau aktivitas kerja.</span>
                        </div>
                        <div class="sub-def-box">
                          <span class="badge bg-danger-subtle text-danger border border-danger-subtle me-1.5 fs-9">KEKERASAN STAFF</span>
                          <span>Potensi atau kemungkinan seorang pegawai atau pekerja mengalami, menerima, atau bahkan melakukan tindakan kekerasan, ancaman, pelecehan, dan intimidasi di lingkungan kerja.</span>
                        </div>
                      </div>
                    </td>
                  </tr>
                  <tr v-if="!filteredKlasifikasis.length">
                    <td colspan="4" class="text-center py-4 text-muted small">Tidak ada klasifikasi yang cocok dengan pencarian.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- 6 Ruang Lingkup Sasaran Dampak -->
      <div class="col-12 col-xl-4">
        <div class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-header bg-white py-3 px-4 border-bottom d-flex align-items-center justify-content-between">
            <div>
              <h6 class="fw-bold text-slate-800 mb-0">
                <i class="fas fa-crosshairs text-primary me-2"></i>6 Ruang Lingkup Sasaran
              </h6>
              <div class="text-muted fs-9 mt-0.5">Area pihak / objek terdampak risiko</div>
            </div>
            <span class="badge bg-slate-100 text-slate-700 border rounded-pill px-2.5 py-1 fs-9 fw-semibold">
              {{ filteredRuangLingkups.length }} Item
            </span>
          </div>
          <div class="card-body p-3">
            <div class="d-flex flex-column gap-2">
              <div
                v-for="(rl, idx) in filteredRuangLingkups"
                :key="rl.id_ruang_lingkup"
                class="p-2.5 rounded-3 border bg-slate-50 d-flex align-items-start gap-2.5"
              >
                <div class="scope-num flex-shrink-0">{{ rl.urutan || idx + 1 }}</div>
                <div>
                  <div class="fw-bold text-slate-800 small">{{ rl.nama_ruang_lingkup }}</div>
                  <div v-if="rl.deskripsi" class="text-muted fs-9 mt-0.5">{{ rl.deskripsi }}</div>
                </div>
              </div>
              <div v-if="!filteredRuangLingkups.length" class="text-center py-4 text-muted small">
                Tidak ada ruang lingkup yang cocok.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== SECTION 2: SKALA PERINGKAT / SKOR RISIKO ==================== -->
    <div v-if="showSection('skala')" class="row g-3 mb-3">
      <!-- Dampak Klinis -->
      <div class="col-12 col-lg-6">
        <div class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-header bg-white py-3 px-4 border-bottom d-flex align-items-center justify-content-between">
            <div>
              <h6 class="fw-bold text-slate-800 mb-0">
                <i class="fas fa-heartbeat text-danger me-2"></i>Dampak (D) — Klinis
              </h6>
              <div class="text-muted fs-9 mt-0.5">Keparahan cedera / keselamatan pasien</div>
            </div>
            <span class="badge bg-danger-subtle text-danger rounded-pill px-2.5 py-1 fs-9 fw-semibold">Skala 1 – 5</span>
          </div>
          <div class="card-body p-0">
            <table class="table table-hover align-middle mb-0 kamus-table">
              <thead class="table-light">
                <tr>
                  <th style="width: 56px;" class="text-center ps-3">Skor</th>
                  <th style="width: 140px;">Kategori</th>
                  <th class="pe-3">Kriteria Dampak Klinis</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in filteredDampakKlinis" :key="`dk-${row.skor}`">
                  <td class="text-center ps-3">
                    <span class="score-dot" :class="row.badgeClass">{{ row.skor }}</span>
                  </td>
                  <td class="fw-bold text-slate-800 small">{{ row.label }}</td>
                  <td class="small text-slate-600 pe-3">{{ row.deskripsi }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Dampak Non-Klinis -->
      <div class="col-12 col-lg-6">
        <div class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-header bg-white py-3 px-4 border-bottom d-flex align-items-center justify-content-between">
            <div>
              <h6 class="fw-bold text-slate-800 mb-0">
                <i class="fas fa-building text-indigo me-2"></i>Dampak (D) — Non-Klinis
              </h6>
              <div class="text-muted fs-9 mt-0.5">Finansial, operasional, hukum &amp; reputasi RS</div>
            </div>
            <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 fs-9 fw-semibold">Skala 1 – 5</span>
          </div>
          <div class="card-body p-0">
            <table class="table table-hover align-middle mb-0 kamus-table">
              <thead class="table-light">
                <tr>
                  <th style="width: 56px;" class="text-center ps-3">Skor</th>
                  <th style="width: 140px;">Kategori</th>
                  <th class="pe-3">Kriteria Dampak Non-Klinis</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in filteredDampakNonKlinis" :key="`dnk-${row.skor}`">
                  <td class="text-center ps-3">
                    <span class="score-dot" :class="row.badgeClass">{{ row.skor }}</span>
                  </td>
                  <td class="fw-bold text-slate-800 small">{{ row.label }}</td>
                  <td class="small text-slate-600 pe-3">{{ row.deskripsi }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Probabilitas / Kemungkinan (F) -->
      <div class="col-12 col-lg-7">
        <div class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-header bg-white py-3 px-4 border-bottom d-flex align-items-center justify-content-between">
            <div>
              <h6 class="fw-bold text-slate-800 mb-0">
                <i class="fas fa-chart-bar text-warning me-2"></i>Probabilitas / Kemungkinan (F)
              </h6>
              <div class="text-muted fs-9 mt-0.5">Frekuensi perkiraan terjadinya risiko</div>
            </div>
            <span class="badge bg-warning-subtle text-warning-emphasis rounded-pill px-2.5 py-1 fs-9 fw-semibold">Skala 1 – 5</span>
          </div>
          <div class="card-body p-0">
            <table class="table table-hover align-middle mb-0 kamus-table">
              <thead class="table-light">
                <tr>
                  <th style="width: 56px;" class="text-center ps-3">Skor</th>
                  <th style="width: 210px;">Kategori Frekuensi</th>
                  <th class="pe-3">Kriteria Kejadian</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in filteredProbabilitas" :key="`f-${row.skor}`">
                  <td class="text-center ps-3">
                    <span class="score-dot" :class="row.badgeClass">{{ row.skor }}</span>
                  </td>
                  <td class="fw-bold text-slate-800 small">{{ row.label }}</td>
                  <td class="small text-slate-600 pe-3">{{ row.deskripsi }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Ketentuan Tingkat Risiko (R = D x F) -->
      <div class="col-12 col-lg-5">
        <div class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-header bg-white py-3 px-4 border-bottom">
            <h6 class="fw-bold text-slate-800 mb-0">
              <i class="fas fa-traffic-light text-success me-2"></i>Ketentuan Tindakan (R = D × F)
            </h6>
            <div class="text-muted fs-9 mt-0.5">Matriks tingkatan risiko 5×5 &amp; respon manajemen</div>
          </div>
          <div class="card-body p-3 d-flex flex-column gap-2.5 small">
            <div class="p-2.5 rounded-3 bg-danger-subtle border border-danger-subtle">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <strong class="text-danger">EKSTREM (Merah)</strong>
                <span class="badge bg-danger font-monospace">Skor 15 – 25</span>
              </div>
              <div class="text-slate-700 fs-9">Tindakan segera oleh Direksi &amp; Komite PMKP dalam 1×24 jam, eskalasi prioritas tinggi.</div>
            </div>
            <div class="p-2.5 rounded-3 bg-warning-subtle border border-warning-subtle">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <strong class="text-warning-emphasis">TINGGI (Kuning)</strong>
                <span class="badge bg-warning text-dark font-monospace">Skor 8 – 12</span>
              </div>
              <div class="text-slate-700 fs-9">Diperlukan rencana penanganan terinci, pengendalian aktif &amp; tinjauan berkala Kepala Unit.</div>
            </div>
            <div class="p-2.5 rounded-3 bg-success-subtle border border-success-subtle">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <strong class="text-success">SEDANG (Hijau)</strong>
                <span class="badge bg-success font-monospace">Skor 4 – 6</span>
              </div>
              <div class="text-slate-700 fs-9">Penanganan melalui prosedur rutin (SPO) dan monitoring bulanan oleh penanggung jawab unit.</div>
            </div>
            <div class="p-2.5 rounded-3 bg-info-subtle border border-info-subtle">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <strong class="text-info-emphasis">RENDAH (Biru)</strong>
                <span class="badge bg-info text-white font-monospace">Skor 1 – 3</span>
              </div>
              <div class="text-slate-700 fs-9">Risiko dapat diterima (<em>acceptable</em>), cukup dikendalikan dengan SPO berjalan &amp; tinjauan tahunan.</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== SECTION 3: REKOMENDASI PENGENDALIAN RISIKO ==================== -->
    <div v-if="showSection('pengendalian')" class="row g-3 mb-3">
      <div class="col-12">
        <div class="card border-0 shadow-sm rounded-4">
          <div class="card-header bg-white py-3 px-4 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <h6 class="fw-bold text-slate-800 mb-0">
                <i class="fas fa-shield-halved text-primary me-2"></i>Kamus Rekomendasi Pengendalian Risiko (6 Strategi)
              </h6>
              <div class="text-muted fs-9 mt-0.5">Terdiri dari 4 strategi Risk Control dan 2 strategi Risk Financing sesuai Master Excel 2027</div>
            </div>
            <div class="d-flex gap-2">
              <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 fs-9 fw-semibold">4 Risk Control</span>
              <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 fs-9 fw-semibold">2 Risk Financing</span>
            </div>
          </div>
          <div class="card-body p-3 p-md-4">
            <div class="row g-3">
              <div v-for="item in filteredPengendalian" :key="item.kode" class="col-12 col-lg-6">
                <div class="control-card h-100 p-3 rounded-3 border">
                  <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <div class="d-flex align-items-center gap-2">
                      <div class="control-icon" :class="item.iconBg">
                        <i :class="['fas', item.icon]"></i>
                      </div>
                      <div>
                        <div class="fw-bold text-slate-800 small">{{ item.judul }}</div>
                        <div class="text-muted fs-9">{{ item.subjudul }}</div>
                      </div>
                    </div>
                    <span class="badge rounded-pill fs-9" :class="item.group === 'Risk Control' ? 'bg-primary-subtle text-primary' : 'bg-success-subtle text-success'">
                      {{ item.group }}
                    </span>
                  </div>
                  <p class="small text-slate-600 mb-2 lh-base">{{ item.definisi }}</p>
                  <div v-if="item.contoh && item.contoh.length" class="contoh-box p-2.5 rounded-3">
                    <div class="fw-semibold text-slate-700 fs-9 mb-1">
                      <i class="fas fa-lightbulb text-warning me-1"></i>Contoh Penerapan di Rumah Sakit:
                    </div>
                    <ul class="mb-0 ps-3 fs-9 text-slate-600 d-flex flex-column gap-1">
                      <li v-for="(c, ci) in item.contoh" :key="ci">{{ c }}</li>
                    </ul>
                  </div>
                </div>
              </div>
              <div v-if="!filteredPengendalian.length" class="col-12 text-center py-4 text-muted small">
                Tidak ada strategi pengendalian yang cocok dengan pencarian.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== SECTION 4: GLOSARIUM ISTILAH DAFTAR RISIKO ==================== -->
    <div v-if="showSection('glosarium')" class="row g-3">
      <div class="col-12">
        <div class="card border-0 shadow-sm rounded-4">
          <div class="card-header bg-white py-3 px-4 border-bottom d-flex align-items-center justify-content-between">
            <div>
              <h6 class="fw-bold text-slate-800 mb-0">
                <i class="fas fa-book-open text-primary me-2"></i>Glosarium Istilah &amp; Kolom Daftar Risiko
              </h6>
              <div class="text-muted fs-9 mt-0.5">Panduan pengisian setiap kolom pada formulir Daftar Risiko (Risk Register)</div>
            </div>
            <span class="badge bg-slate-100 text-slate-700 border rounded-pill px-2.5 py-1 fs-9 fw-semibold">
              {{ filteredGlosarium.length }} Istilah
            </span>
          </div>
          <div class="card-body p-3 p-md-4">
            <div class="row g-3">
              <div v-for="(g, gi) in filteredGlosarium" :key="gi" class="col-12 col-md-6">
                <div class="glosarium-card h-100 p-3 rounded-3 border bg-white">
                  <div class="d-flex align-items-center gap-2 mb-1.5">
                    <span class="glosarium-icon bg-primary-subtle text-primary">
                      <i :class="['fas', g.icon]"></i>
                    </span>
                    <h6 class="fw-bold text-slate-800 mb-0 small">{{ g.istilah }}</h6>
                  </div>
                  <p class="small text-slate-600 mb-0 lh-base">{{ g.definisi }}</p>
                </div>
              </div>
              <div v-if="!filteredGlosarium.length" class="col-12 text-center py-4 text-muted small">
                Tidak ada istilah glosarium yang cocok dengan pencarian.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import manajemenRisikoService from '../../services/manajemenRisikoService'

const klasifikasis = ref([])
const ruangLingkups = ref([])
const activeTab = ref('all')
const searchQuery = ref('')

const tabs = [
  { key: 'all', label: 'Semua Kamus', icon: 'fa-th-large' },
  { key: 'klasifikasi', label: 'Klasifikasi & Ruang Lingkup', icon: 'fa-layer-group', count: '11 + 6' },
  { key: 'skala', label: 'Skala Dampak & Probabilitas', icon: 'fa-chart-bar', count: 'D & F' },
  { key: 'pengendalian', label: 'Rekomendasi Pengendalian', icon: 'fa-shield-halved', count: '6' },
  { key: 'glosarium', label: 'Glosarium Istilah', icon: 'fa-book-open', count: '8' }
]

const showSection = (key) => activeTab.value === 'all' || activeTab.value === key

// Skala Dampak Klinis (Excel KAMUS R29-R34)
const dampakKlinis = [
  { skor: 1, label: 'SANGAT RENDAH', badgeClass: 'dot-1', deskripsi: 'Tidak ada cedera atau cedera sangat ringan (pertolongan pertama), tidak memperpanjang perawatan.' },
  { skor: 2, label: 'RENDAH', badgeClass: 'dot-2', deskripsi: 'Cedera ringan hingga sedang, butuh pertolongan pertama, bisa jadi memperpanjang perawatan.' },
  { skor: 3, label: 'SEDANG', badgeClass: 'dot-3', deskripsi: 'Cedera sedang/berat, fungsi motorik/sensorik berkurang (reversibel), memperpanjang rawat inap, cedera luas/berat.' },
  { skor: 4, label: 'TINGGI', badgeClass: 'dot-4', deskripsi: 'Kehilangan fungsi utama permanen (motorik, sensorik, psikologis) yang tidak berhubungan dengan penyakit, kehilangan fungsi vital.' },
  { skor: 5, label: 'SANGAT TINGGI', badgeClass: 'dot-5', deskripsi: 'Kematian pasien yang tidak berhubungan dengan penyakitnya.' }
]

// Skala Dampak Non-Klinis (Excel KAMUS R35-R40)
const dampakNonKlinis = [
  { skor: 1, label: 'SANGAT RENDAH', badgeClass: 'dot-1', deskripsi: 'Kerugian finansial kecil, gangguan operasional minimal.' },
  { skor: 2, label: 'RENDAH', badgeClass: 'dot-2', deskripsi: 'Kerugian finansial sedang, gangguan operasional terbatas.' },
  { skor: 3, label: 'SEDANG', badgeClass: 'dot-3', deskripsi: 'Kerugian finansial signifikan, gangguan operasional substansial.' },
  { skor: 4, label: 'TINGGI', badgeClass: 'dot-4', deskripsi: 'Kerugian finansial sangat besar, dampak hukum/reputasi signifikan.' },
  { skor: 5, label: 'SANGAT TINGGI', badgeClass: 'dot-5', deskripsi: 'Kerugian finansial luar biasa, kebangkrutan, sanksi hukum berat, atau kerugian reputasi permanen.' }
]

// Skala Probabilitas / Kemungkinan (Excel KAMUS R41-R46)
const probabilitasList = [
  { skor: 1, label: 'HAMPIR TIDAK TERJADI / SANGAT JARANG', badgeClass: 'dot-1', deskripsi: 'Sangat kecil kemungkinannya terjadi, mungkin belum pernah terjadi (misalnya < 1 kali dalam 5 tahun).' },
  { skor: 2, label: 'JARANG TERJADI', badgeClass: 'dot-2', deskripsi: 'Kecil kemungkinannya terjadi, mungkin terjadi dalam kurun waktu 2 – 5 tahun.' },
  { skor: 3, label: 'MUNGKIN TERJADI / BEBERAPA KALI TERJADI', badgeClass: 'dot-3', deskripsi: 'Ada kemungkinan terjadi, mungkin terjadi 1 kali dalam 1 – 2 tahun.' },
  { skor: 4, label: 'SERING TERJADI', badgeClass: 'dot-4', deskripsi: 'Kemungkinan besar terjadi, terjadi beberapa kali dalam setahun (misalnya 3 – 5 kali per tahun).' },
  { skor: 5, label: 'SANGAT SERING TERJADI', badgeClass: 'dot-5', deskripsi: 'Hampir pasti atau pasti terjadi, dapat terjadi setiap saat atau dalam satu tahun lebih dari 5 kali.' }
]

// Kamus 6 Rekomendasi Pengendalian Risiko (Excel KAMUS R47-R53)
const pengendalianList = [
  {
    kode: 'avoid',
    group: 'Risk Control',
    judul: 'Avoid (Menghindari Risiko)',
    subjudul: 'Eliminasi sumber risiko secara menyeluruh',
    icon: 'fa-ban',
    iconBg: 'bg-danger-subtle text-danger',
    definisi: 'Penghindaran risiko berarti menghilangkan kemungkinan terjadinya suatu risiko secara keseluruhan dengan menghentikan atau tidak menjalankan aktivitas berisiko tinggi.',
    contoh: [
      'Tidak menawarkan layanan tertentu yang tidak memiliki kesiapan sarana/SDM.',
      'Menghentikan penggunaan peralatan medis/non-medis yang tidak aman.',
      'Merujuk/menolak pasien pada kondisi tertentu di luar kompetensi fasilitas RS.',
      'Mengubah jadwal kegiatan yang berisiko tinggi.'
    ]
  },
  {
    kode: 'mitigasi',
    group: 'Risk Control',
    judul: 'Mitigasi (Mengurangi Risiko)',
    subjudul: 'Menurunkan probabilitas maupun keparahan dampak',
    icon: 'fa-shield-halved',
    iconBg: 'bg-primary-subtle text-primary',
    definisi: 'Serangkaian tindakan strategis dan proaktif yang dirancang untuk mengurangi kemungkinan terjadinya dampak buruk, menurunkan keparahan risiko, atau meminimalkan konsekuensi negatif terhadap pasien, staf, dan operasional rumah sakit melalui identifikasi, analisis, perancangan, implementasi, serta pemantauan rencana pencegahan dan pengendalian.',
    contoh: [
      'Independent double check oleh 2 petugas pada pemberian obat High Alert.',
      'Implementasi failover server / backup database berkala untuk mencegah downtime SIMRS.'
    ]
  },
  {
    kode: 'segregasi',
    group: 'Risk Control',
    judul: 'Segregasi (Memisahkan Risiko)',
    subjudul: 'Pemisahan data, area fisik, tugas, dan jenis risiko',
    icon: 'fa-arrows-split-up-and-left',
    iconBg: 'bg-warning-subtle text-warning-emphasis',
    definisi: 'Pemisahan atau pengelompokan risiko berdasarkan jenisnya atau berdasarkan area/departemen untuk mengelola, mengidentifikasi, dan mengendalikannya secara lebih efektif sehingga mengurangi potensi kerugian besar.',
    contoh: [
      'Pemisahan Data: Memisahkan data medis pasien dengan data keuangan untuk mengurangi risiko kebocoran/penyalahgunaan.',
      'Pemisahan Area Fisik: Memisahkan area risiko infeksi tinggi (UGD/ICU) dari area rawat jalan umum atau ruang kerja staf berbeda.',
      'Pemisahan Tugas (Segregation of Duties): Pencatat transaksi berbeda dengan pihak yang menyetujui pembayaran untuk mencegah kecurangan.',
      'Pemisahan Jenis Risiko: Mengelola risiko klinis terpisah dari risiko IT (serangan siber) atau risiko SDM (kecelakaan kerja).'
    ]
  },
  {
    kode: 'administrasi',
    group: 'Risk Control',
    judul: 'Administrasi (SPO, Pelaporan & Audit)',
    subjudul: 'Sistem, prosedur, dokumentasi & tata kelola',
    icon: 'fa-clipboard-check',
    iconBg: 'bg-info-subtle text-info-emphasis',
    definisi: 'Rangkaian sistem, proses, prosedur, dan struktur pelaporan yang dirancang untuk mendukung identifikasi, analisis, evaluasi, dan pengendalian risiko baik yang bersifat klinis maupun operasional.',
    contoh: [
      'Penyusunan & revisi SPO, checklist keselamatan, serta dokumentasi pencatatan.',
      'Pengelolaan data, pelaporan insiden, koordinasi lintas unit, serta pemantauan dan audit berkala.'
    ]
  },
  {
    kode: 'retensi',
    group: 'Risk Financing',
    judul: 'Retensi (Menanggung Sendiri)',
    subjudul: 'Penerimaan & pencadangan kerugian secara sadar',
    icon: 'fa-wallet',
    iconBg: 'bg-secondary-subtle text-secondary',
    definisi: 'Strategi di mana rumah sakit memutuskan untuk menanggung sendiri potensi konsekuensi finansial atau kerugian dari risiko tertentu secara sadar dengan menyiapkan alokasi cadangan internal.',
    contoh: [
      'Menyediakan pos anggaran cadangan pemeliharaan alat atau kas darurat operasional.'
    ]
  },
  {
    kode: 'transfer',
    group: 'Risk Financing',
    judul: 'Transfer (Mengalihkan Risiko)',
    subjudul: 'Pengalihan beban kerugian ke pihak ketiga',
    icon: 'fa-handshake-angle',
    iconBg: 'bg-success-subtle text-success',
    definisi: 'Mengalihkan sebagian atau seluruh tanggung jawab maupun beban kerugian finansial akibat risiko ke pihak lain melalui perjanjian kerja sama atau polis asuransi.',
    contoh: [
      'Asuransi aset bangunan/peralatan medis, asuransi profesi, serta kontrak SLA / garansi pemeliharaan vendor.'
    ]
  }
]

// Glosarium Istilah Utama (Excel KAMUS R2-R3, R25-R27, R54-R56)
const glosariumList = [
  {
    istilah: 'Proses Kerja (Identifikasi Tindakan / Kejadian)',
    icon: 'fa-diagram-project',
    definisi: 'Rangkaian aktivitas, prosedur, atau alur kerja spesifik yang terjadi di berbagai unit atau departemen di rumah sakit yang memiliki potensi menimbulkan risiko atau bahaya.'
  },
  {
    istilah: 'Sasaran',
    icon: 'fa-bullseye',
    definisi: 'Tujuan spesifik yang ingin dicapai oleh manajemen risiko dalam mengelola potensi bahaya dan insiden di lingkungan rumah sakit.'
  },
  {
    istilah: 'Identifikasi Risiko',
    icon: 'fa-triangle-exclamation',
    definisi: 'Proses sistematis untuk menemukan, mengenali, dan mencatat semua potensi kejadian atau ancaman (baik klinis maupun non-klinis) yang dapat membahayakan pasien, staf, pengunjung, atau tujuan rumah sakit — seperti kesalahan obat, cedera tertusuk jarum, kegagalan peralatan, hingga risiko finansial — untuk dianalisis dan dikelola agar keselamatan dan mutu layanan meningkat.'
  },
  {
    istilah: 'Sumber Risiko',
    icon: 'fa-sitemap',
    definisi: 'Segala sesuatu (elemen internal/eksternal, proses, atau aktivitas) yang berpotensi menimbulkan kejadian tak diinginkan (risiko) yang dapat berdampak negatif terhadap pencapaian tujuan rumah sakit.'
  },
  {
    istilah: 'Pengendalian yang Sudah Ada',
    icon: 'fa-shield-alt',
    definisi: 'Serangkaian tindakan sistematis yang telah berjalan saat ini untuk mengurangi atau menghilangkan potensi kerugian dari bahaya yang teridentifikasi (klinis, non-klinis, operasional) agar keselamatan pasien dan staf terjamin.'
  },
  {
    istilah: 'Tanggal Tinjauan',
    icon: 'fa-calendar-check',
    definisi: 'Waktu yang dijadwalkan atau aktual ketika daftar risiko ditinjau ulang, dievaluasi, dan diperbarui secara sistematis oleh tim manajemen risiko atau komite terkait.'
  },
  {
    istilah: 'Tanggal Dikeluarkan Daftar Risiko',
    icon: 'fa-calendar-day',
    definisi: 'Tanggal saat dokumen formal register risiko (risk register) secara resmi diterbitkan, disetujui, atau diselesaikan oleh pihak manajemen rumah sakit atau unit yang berwenang.'
  },
  {
    istilah: 'Pemilik Risiko (Risk Owner)',
    icon: 'fa-user-tie',
    definisi: 'Pimpinan unit kerja atau individu yang bertanggung jawab langsung mengawasi, mengendalikan, dan merespons risiko spesifik yang terjadi di area atau kegiatan mereka — mulai dari risiko klinis hingga operasional (staf, keuangan, fasilitas) — serta bertanggung jawab atas implementasi mitigasi agar tujuan rumah sakit tercapai.'
  }
]

const matchSearch = (text) => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return true
  return String(text || '').toLowerCase().includes(q)
}

const filteredKlasifikasis = computed(() =>
  klasifikasis.value.filter(k =>
    matchSearch(k.kode) ||
    matchSearch(k.nama_klasifikasi) ||
    matchSearch(k.deskripsi) ||
    (k.kode === 'SDM' && (matchSearch('kesehatan staff') || matchSearch('kekerasan staff')))
  )
)

const filteredRuangLingkups = computed(() =>
  ruangLingkups.value.filter(rl => matchSearch(rl.nama_ruang_lingkup) || matchSearch(rl.deskripsi))
)

const filteredDampakKlinis = computed(() =>
  dampakKlinis.filter(r => matchSearch(r.label) || matchSearch(r.deskripsi) || matchSearch(r.skor))
)

const filteredDampakNonKlinis = computed(() =>
  dampakNonKlinis.filter(r => matchSearch(r.label) || matchSearch(r.deskripsi) || matchSearch(r.skor))
)

const filteredProbabilitas = computed(() =>
  probabilitasList.filter(r => matchSearch(r.label) || matchSearch(r.deskripsi) || matchSearch(r.skor))
)

const filteredPengendalian = computed(() =>
  pengendalianList.filter(item =>
    matchSearch(item.judul) ||
    matchSearch(item.subjudul) ||
    matchSearch(item.group) ||
    matchSearch(item.definisi) ||
    (item.contoh || []).some(c => matchSearch(c))
  )
)

const filteredGlosarium = computed(() =>
  glosariumList.filter(g => matchSearch(g.istilah) || matchSearch(g.definisi))
)

onMounted(async () => {
  try {
    const res = await manajemenRisikoService.getMeta()
    if (res.data?.success) {
      klasifikasis.value = res.data.data.klasifikasis || []
      ruangLingkups.value = res.data.data.ruang_lingkups || []
    }
  } catch (err) {
    console.error('Failed to load kamus metadata', err)
  }
})
</script>

<style scoped>
.main-bg {
  background-color: #f8fafc;
  min-height: calc(100vh - 60px);
}
.header-gradient {
  background: linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%);
}
.header-icon {
  width: 46px;
  height: 46px;
}
.page-title {
  font-size: 1.25rem;
  letter-spacing: -0.015em;
}
.fs-9 {
  font-size: 0.74rem;
}
.text-indigo {
  color: #4f46e5;
}
.kamus-pill-btn {
  border: 1px solid #e2e8f0;
  background-color: #f8fafc;
  color: #475569;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 6px 13px;
  border-radius: 999px;
  transition: all 0.16s ease;
}
.kamus-pill-btn:hover {
  background-color: #eff6ff;
  border-color: #bfdbfe;
  color: #1d4ed8;
}
.kamus-pill-btn.is-active {
  background-color: #0d6efd;
  border-color: #0d6efd;
  color: #ffffff;
  box-shadow: 0 3px 10px rgba(13, 110, 253, 0.24);
}
.kamus-pill-badge {
  font-size: 0.68rem;
  padding: 1px 7px;
  border-radius: 999px;
  background-color: #ffffff;
  color: #475569;
  border: 1px solid #e2e8f0;
}
.kamus-pill-btn.is-active .kamus-pill-badge {
  background-color: rgba(255, 255, 255, 0.22);
  color: #ffffff;
  border-color: transparent;
}
.card .card-header {
  background: #ffffff !important;
  background-image: none !important;
  color: #1e293b !important;
  text-align: left !important;
}
.kamus-table th {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
  padding-top: 10px;
  padding-bottom: 10px;
}
.kamus-table td {
  padding-top: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid #f1f5f9;
}
.sub-def-box {
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 0.76rem;
  line-height: 1.45;
}
.scope-num {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background-color: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  font-weight: 700;
  font-size: 0.78rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.score-dot {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 0.82rem;
}
.dot-1 { background: #e0f2fe; color: #0369a1; }
.dot-2 { background: #dcfce7; color: #15803d; }
.dot-3 { background: #fef9c3; color: #a16207; }
.dot-4 { background: #ffedd5; color: #c2410c; }
.dot-5 { background: #fee2e2; color: #b91c1c; }
.control-card {
  background-color: #ffffff;
  border-color: #e2e8f0 !important;
  transition: box-shadow 0.16s ease, border-color 0.16s ease;
}
.control-card:hover {
  border-color: #bfdbfe !important;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06);
}
.control-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
}
.contoh-box {
  background-color: #f8fafc;
  border: 1px dashed #cbd5e1;
}
.glosarium-card {
  border-color: #e2e8f0 !important;
}
.glosarium-icon {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.82rem;
}
</style>
