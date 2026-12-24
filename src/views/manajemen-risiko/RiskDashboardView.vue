<template>
  <div class="container-fluid py-3 px-3 px-md-4 main-bg">
    <!-- Header Section -->
    <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-3">
      <div>
        <h4 class="fw-bold text-slate-800 mb-1 d-flex align-items-center gap-2 page-title">
          <i class="fas fa-shield-halved text-rose-600"></i> Dashboard Manajemen Risiko
        </h4>
        <p class="text-slate-500 mb-0 small">
          Pemantauan profil risiko rumah sakit, matriks grading 5×5 (Inheren vs Residual), dan efektivitas mitigasi.
        </p>
      </div>

      <div class="header-controls d-flex align-items-center gap-2 flex-wrap">
        <!-- Filter Periode -->
        <select v-model="selectedPeriode" @change="fetchDashboardData" class="form-select form-select-sm header-select shadow-none border-slate-200">
          <option v-if="!periodes.length" value="">Memuat periode...</option>
          <option v-for="p in periodes" :key="p.id_periode" :value="p.id_periode">
            {{ p.nama_periode }} ({{ p.tahun }})
          </option>
        </select>

        <!-- Filter Unit + Refresh -->
        <div class="header-unit-group d-flex align-items-center gap-2">
          <v-select
            v-model="selectedUnit"
            :options="departemens"
            :reduce="u => u.dep_id"
            label="nama"
            placeholder="Semua Unit Kerja"
            class="v-select-custom header-v-select"
            @update:modelValue="fetchDashboardData"
          >
            <template #no-options>
              <div class="text-muted small p-2 text-center">Unit tidak ditemukan</div>
            </template>
          </v-select>

          <button @click="reloadData" class="btn btn-sm btn-light border shadow-none header-refresh-btn" title="Refresh">
            <i class="fas fa-sync-alt text-secondary" :class="{ 'fa-spin': isLoading }"></i>
          </button>
        </div>

        <router-link to="/manajemen-risiko/register" class="btn btn-sm btn-primary rounded-3 shadow-none d-flex align-items-center justify-content-center gap-1.5 header-cta-btn">
          <i class="fas fa-clipboard-list"></i>
          <span>Buka Risk Register</span>
        </router-link>
      </div>
    </div>

    <!-- Summary KPI Stat Cards -->
    <div class="row g-2 g-md-3 mb-3">
      <!-- Total Risiko -->
      <div class="col-6 col-md-3">
        <div class="stat-card h-100">
          <div class="stat-icon bg-blue-light text-blue-600">
            <i class="fas fa-shield-virus"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">Total Teridentifikasi</span>
            <div class="stat-value text-slate-800">{{ stats.total_risiko || 0 }}</div>
            <span class="stat-sub text-muted">Seluruh Unit</span>
          </div>
        </div>
      </div>

      <!-- Risiko Ekstrem (Merah) -->
      <div class="col-6 col-md-3">
        <div class="stat-card h-100 border-danger-subtle">
          <div class="stat-icon bg-red-light text-red-600">
            <i class="fas fa-radiation"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">Risiko Ekstrem (Merah)</span>
            <div class="d-flex align-items-baseline gap-1.5 flex-wrap">
              <span class="stat-value text-danger">{{ stats.level_awal_counts?.ekstrem || 0 }}</span>
              <span v-if="stats.level_sisa_counts" class="badge bg-emerald-light text-emerald-600 rounded-pill stat-sisa-badge">
                Sisa: {{ stats.level_sisa_counts?.ekstrem || 0 }}
              </span>
            </div>
            <span class="stat-sub text-danger-subtle fw-semibold">Prioritas Direksi</span>
          </div>
        </div>
      </div>

      <!-- Risiko Tinggi (Kuning) -->
      <div class="col-6 col-md-3">
        <div class="stat-card h-100">
          <div class="stat-icon bg-amber-light text-amber-600">
            <i class="fas fa-triangle-exclamation"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">Risiko Tinggi (Kuning)</span>
            <div class="d-flex align-items-baseline gap-1.5 flex-wrap">
              <span class="stat-value text-amber-600">{{ stats.level_awal_counts?.tinggi || 0 }}</span>
              <span v-if="stats.level_sisa_counts" class="badge bg-emerald-light text-emerald-600 rounded-pill stat-sisa-badge">
                Sisa: {{ stats.level_sisa_counts?.tinggi || 0 }}
              </span>
            </div>
            <span class="stat-sub text-muted">Mitigasi Manajemen</span>
          </div>
        </div>
      </div>

      <!-- Status Treatment Monitoring -->
      <div class="col-6 col-md-3">
        <div class="stat-card h-100">
          <div class="stat-icon bg-emerald-light text-emerald-600">
            <i class="fas fa-circle-check"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">Status Penanganan</span>
            <div class="d-flex align-items-center gap-1.5 flex-wrap mt-1">
              <span class="badge bg-primary-subtle text-primary border px-2 py-0.5 stat-status-badge" title="Sedang Diproses">
                Progress: {{ stats.status_counts?.in_progress || 0 }}
              </span>
              <span class="badge bg-success-subtle text-success border px-2 py-0.5 stat-status-badge" title="Selesai / Terkendali">
                Closed: {{ stats.status_counts?.closed || 0 }}
              </span>
            </div>
            <span class="stat-sub text-muted mt-1">Open: {{ stats.status_counts?.open || 0 }} item</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Matriks Risiko 5x5 (Inheren vs Residual) Side by Side -->
    <div class="row g-3 mb-4">
      <!-- Heatmap Risiko Awal (Inheren) -->
      <div class="col-12 col-xl-6">
        <div class="card card-clean h-100 shadow-sm border-0">
          <div class="card-header d-flex align-items-center justify-content-between">
            <div class="d-flex align-items-center gap-2.5">
              <div class="icon-indicator">
                <i class="fas fa-layer-group"></i>
              </div>
              <div>
                <h6 class="fw-bold text-slate-800 mb-0" style="font-size: 0.95rem;">Matriks Risiko Awal (Inheren)</h6>
                <small class="text-muted" style="font-size: 0.72rem;">Tingkat risiko alami sebelum upaya mitigasi</small>
              </div>
            </div>
            <span class="badge-clean">
              Inheren
            </span>
          </div>
          <div class="card-body p-3">
            <div class="matrix-wrapper">
              <div class="matrix-y-axis">
                <span class="y-label">DAMPAK (SEVERITY)</span>
              </div>
              <div class="matrix-grid-container">
                <table class="table table-bordered matrix-table mb-0 text-center">
                  <thead>
                    <tr>
                      <th class="axis-header" style="width: 140px;">Dampak \ Prob</th>
                      <th v-for="f in 5" :key="f" class="prob-header">
                        F{{ f }}
                        <div class="small fw-normal text-muted" style="font-size: 0.65rem;">{{ getProbShort(f) }}</div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="d in [5, 4, 3, 2, 1]" :key="d">
                      <td class="impact-header text-start">
                        <strong>D{{ d }}</strong> <span class="small text-muted" style="font-size: 0.7rem;">{{ getImpactShort(d) }}</span>
                      </td>
                      <td 
                        v-for="f in 5" 
                        :key="f"
                        :class="['matrix-cell', getCellColorClass(d, f), { 'matrix-cell-clickable': stats.matrix_awal?.[`${d}_${f}`] > 0 }]"
                        :title="stats.matrix_awal?.[`${d}_${f}`] ? `Klik untuk melihat ${stats.matrix_awal[`${d}_${f}`]} risiko (D${d} × F${f} = ${d * f})` : ''"
                        @click="openMatrixRisksModal('awal', d, f)"
                      >
                        <div class="cell-score">{{ d * f }}</div>
                        <div v-if="stats.matrix_awal?.[`${d}_${f}`]" class="cell-badge">
                          {{ stats.matrix_awal[`${d}_${f}`] }}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <!-- Matrix Legend -->
            <div class="d-flex align-items-center justify-content-center gap-3 mt-3 flex-wrap small">
              <div class="d-flex align-items-center gap-1.5">
                <span class="legend-box bg-cell-blue"></span> <span>Rendah (1-3)</span>
              </div>
              <div class="d-flex align-items-center gap-1.5">
                <span class="legend-box bg-cell-green"></span> <span>Sedang (4-6)</span>
              </div>
              <div class="d-flex align-items-center gap-1.5">
                <span class="legend-box bg-cell-yellow"></span> <span>Tinggi (8-12)</span>
              </div>
              <div class="d-flex align-items-center gap-1.5">
                <span class="legend-box bg-cell-red"></span> <span>Ekstrem (15-25)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Heatmap Risiko Sisa (Residual) -->
      <div class="col-12 col-xl-6">
        <div class="card card-clean h-100 shadow-sm border-0">
          <div class="card-header d-flex align-items-center justify-content-between">
            <div class="d-flex align-items-center gap-2.5">
              <div class="icon-indicator">
                <i class="fas fa-shield-halved"></i>
              </div>
              <div>
                <h6 class="fw-bold text-slate-800 mb-0" style="font-size: 0.95rem;">Matriks Risiko Sisa (Residual)</h6>
                <small class="text-muted" style="font-size: 0.72rem;">Tingkat risiko setelah pengendalian & mitigasi</small>
              </div>
            </div>
            <span class="badge-clean">
              Residual
            </span>
          </div>
          <div class="card-body p-3">
            <div class="matrix-wrapper">
              <div class="matrix-y-axis">
                <span class="y-label">DAMPAK (SEVERITY)</span>
              </div>
              <div class="matrix-grid-container">
                <table class="table table-bordered matrix-table mb-0 text-center">
                  <thead>
                    <tr>
                      <th class="axis-header" style="width: 140px;">Dampak \ Prob</th>
                      <th v-for="f in 5" :key="f" class="prob-header">
                        F{{ f }}
                        <div class="small fw-normal text-muted" style="font-size: 0.65rem;">{{ getProbShort(f) }}</div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="d in [5, 4, 3, 2, 1]" :key="d">
                      <td class="impact-header text-start">
                        <strong>D{{ d }}</strong> <span class="small text-muted" style="font-size: 0.7rem;">{{ getImpactShort(d) }}</span>
                      </td>
                      <td 
                        v-for="f in 5" 
                        :key="f"
                        :class="['matrix-cell', getCellColorClass(d, f), { 'matrix-cell-clickable': stats.matrix_sisa?.[`${d}_${f}`] > 0 }]"
                        :title="stats.matrix_sisa?.[`${d}_${f}`] ? `Klik untuk melihat ${stats.matrix_sisa[`${d}_${f}`]} risiko sisa (D${d} × F${f} = ${d * f})` : ''"
                        @click="openMatrixRisksModal('sisa', d, f)"
                      >
                        <div class="cell-score">{{ d * f }}</div>
                        <div v-if="stats.matrix_sisa?.[`${d}_${f}`]" class="cell-badge">
                          {{ stats.matrix_sisa[`${d}_${f}`] }}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <!-- Matrix Legend -->
            <div class="d-flex align-items-center justify-content-center gap-3 mt-3 flex-wrap small">
              <div class="d-flex align-items-center gap-1.5">
                <span class="legend-box bg-cell-blue"></span> <span>Rendah (1-3)</span>
              </div>
              <div class="d-flex align-items-center gap-1.5">
                <span class="legend-box bg-cell-green"></span> <span>Sedang (4-6)</span>
              </div>
              <div class="d-flex align-items-center gap-1.5">
                <span class="legend-box bg-cell-yellow"></span> <span>Tinggi (8-12)</span>
              </div>
              <div class="d-flex align-items-center gap-1.5">
                <span class="legend-box bg-cell-red"></span> <span>Ekstrem (15-25)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Breakdown per Klasifikasi & Top Prioritas Risiko -->
    <div class="row g-3">
      <!-- Klasifikasi Table -->
      <div class="col-12 col-lg-7">
        <div class="card card-clean shadow-sm border-0 h-100">
          <div class="card-header d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div class="d-flex align-items-center gap-2.5">
              <div class="icon-indicator">
                <i class="fas fa-cubes-stacked"></i>
              </div>
              <div>
                <h6 class="fw-bold text-slate-800 mb-0" style="font-size: 0.95rem;">Distribusi 11 Klasifikasi Risiko</h6>
                <small class="text-muted" style="font-size: 0.72rem;">Klik header untuk sortir, atau klik baris / angka level untuk melihat breakdown risiko</small>
              </div>
            </div>
            <div class="d-flex align-items-center gap-2">
              <select
                v-model="klasifikasiSortPreset"
                class="form-select form-select-sm"
                style="width: auto; font-size: 0.76rem;"
                @change="applyKlasifikasiPreset"
              >
                <option value="default">Urutan Baku (1–11)</option>
                <option value="total_desc">Total Terbanyak</option>
                <option value="total_asc">Total Terkecil</option>
                <option value="ekstrem_desc">Ekstrem Terbanyak</option>
                <option value="tinggi_desc">Tinggi Terbanyak</option>
                <option value="nama_asc">Nama A–Z</option>
              </select>
            </div>
          </div>
          <div class="card-body p-0">
            <div class="table-responsive">
              <table class="table table-hover table-striped align-middle mb-0" style="font-size: 0.85rem;">
                <thead class="table-light">
                  <tr>
                    <th class="ps-3 sortable-th" @click="toggleKlasifikasiSort('nama_klasifikasi')">
                      Klasifikasi Risiko <i class="fas ms-1" :class="getKlasifikasiSortIcon('nama_klasifikasi')"></i>
                    </th>
                    <th class="text-center sortable-th text-nowrap" style="width: 82px;" @click="toggleKlasifikasiSort('total')">
                      Total <i class="fas ms-1" :class="getKlasifikasiSortIcon('total')"></i>
                    </th>
                    <th class="text-center text-danger sortable-th text-nowrap" style="width: 86px;" @click="toggleKlasifikasiSort('ekstrem')">
                      Ekstrem <i class="fas ms-1" :class="getKlasifikasiSortIcon('ekstrem')"></i>
                    </th>
                    <th class="text-center text-warning-emphasis sortable-th text-nowrap" style="width: 80px;" @click="toggleKlasifikasiSort('tinggi')">
                      Tinggi <i class="fas ms-1" :class="getKlasifikasiSortIcon('tinggi')"></i>
                    </th>
                    <th class="text-center text-success sortable-th text-nowrap" style="width: 82px;" @click="toggleKlasifikasiSort('sedang')">
                      Sedang <i class="fas ms-1" :class="getKlasifikasiSortIcon('sedang')"></i>
                    </th>
                    <th class="text-center text-info sortable-th text-nowrap" style="width: 82px;" @click="toggleKlasifikasiSort('rendah')">
                      Rendah <i class="fas ms-1" :class="getKlasifikasiSortIcon('rendah')"></i>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="k in sortedByKlasifikasi"
                    :key="k.id_klasifikasi"
                    style="cursor: pointer;"
                    title="Klik untuk melihat breakdown daftar risiko klasifikasi ini"
                    @click="openKlasifikasiRisksModal(k, '')"
                  >
                    <td class="ps-3 fw-semibold text-slate-700">
                      {{ k.nama_klasifikasi }}
                    </td>
                    <td class="text-center fw-bold text-primary">{{ k.total }}</td>
                    <td class="text-center">
                      <span
                        v-if="k.ekstrem"
                        class="badge bg-danger rounded-pill clickable-pill"
                        title="Lihat hanya risiko Ekstrem di klasifikasi ini"
                        @click.stop="openKlasifikasiRisksModal(k, 'ekstrem')"
                      >{{ k.ekstrem }}</span>
                      <span v-else class="text-muted">-</span>
                    </td>
                    <td class="text-center">
                      <span
                        v-if="k.tinggi"
                        class="badge bg-warning text-dark rounded-pill clickable-pill"
                        title="Lihat hanya risiko Tinggi di klasifikasi ini"
                        @click.stop="openKlasifikasiRisksModal(k, 'tinggi')"
                      >{{ k.tinggi }}</span>
                      <span v-else class="text-muted">-</span>
                    </td>
                    <td class="text-center">
                      <span
                        v-if="k.sedang"
                        class="badge bg-success rounded-pill clickable-pill"
                        title="Lihat hanya risiko Sedang di klasifikasi ini"
                        @click.stop="openKlasifikasiRisksModal(k, 'sedang')"
                      >{{ k.sedang }}</span>
                      <span v-else class="text-muted">-</span>
                    </td>
                    <td class="text-center">
                      <span
                        v-if="k.rendah"
                        class="badge bg-info text-white rounded-pill clickable-pill"
                        title="Lihat hanya risiko Rendah di klasifikasi ini"
                        @click.stop="openKlasifikasiRisksModal(k, 'rendah')"
                      >{{ k.rendah }}</span>
                      <span v-else class="text-muted">-</span>
                    </td>
                  </tr>
                  <tr v-if="!sortedByKlasifikasi.length">
                    <td colspan="6" class="text-center py-4 text-muted">Belum ada data risiko pada filter ini.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- Top 10 High/Extreme Risks -->
      <div class="col-12 col-lg-5">
        <div class="card card-clean shadow-sm border-0 h-100">
          <div class="card-header d-flex align-items-center justify-content-between">
            <div class="d-flex align-items-center gap-2.5">
              <div class="icon-indicator">
                <i class="fas fa-triangle-exclamation"></i>
              </div>
              <div>
                <h6 class="fw-bold text-slate-800 mb-0" style="font-size: 0.95rem;">Top Prioritas Risiko Inheren</h6>
                <small class="text-muted" style="font-size: 0.72rem;">Skor dampak & frekuensi tertinggi</small>
              </div>
            </div>
            <span class="badge-clean">
              Prioritas
            </span>
          </div>
          <div class="card-body p-2.5">
            <div v-if="stats.top_risks?.length" class="d-flex flex-column gap-2">
              <div 
                v-for="(r, idx) in stats.top_risks" 
                :key="r.id_risiko"
                class="p-2.5 rounded border risk-item-card transition-all"
                :class="{
                  'border-danger-subtle bg-red-50': r.level_awal === 'ekstrem',
                  'border-warning-subtle bg-yellow-50': r.level_awal === 'tinggi',
                  'border-success-subtle': r.level_awal === 'sedang',
                  'border-light': r.level_awal === 'rendah'
                }"
              >
                <div class="d-flex align-items-start justify-content-between gap-2 mb-1">
                  <span class="badge" :class="getLevelBadgeClass(r.level_awal)">
                    {{ r.level_awal.toUpperCase() }} (R: {{ r.skor_awal }})
                  </span>
                  <span class="small text-muted font-monospace">
                    {{ r.departemen?.nama || 'Unit RS' }}
                  </span>
                </div>
                <div class="fw-semibold text-slate-800 small line-clamp-2 mb-1">
                  {{ r.identifikasi_risiko }}
                </div>
                <div class="d-flex align-items-center justify-content-between text-muted" style="font-size: 0.72rem;">
                  <span><i class="fas fa-tag me-1"></i>{{ r.klasifikasi?.nama_klasifikasi }}</span>
                  <span v-if="r.level_sisa" class="text-success fw-semibold">
                    Sisa: {{ r.level_sisa.toUpperCase() }} ({{ r.skor_sisa }})
                  </span>
                </div>
              </div>
            </div>
            <div v-else class="text-center py-5 text-muted small">
              <i class="fas fa-check-double fs-3 text-emerald-500 mb-2 d-block"></i>
              Tidak ada data risiko terdaftar.
            </div>
          </div>
        </div>
      </div>
      <!-- Rekap Jumlah Risk Register per Unit Kerja -->
      <div class="col-12 mt-3">
        <div class="card card-clean shadow-sm border-0">
          <div class="card-header d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div class="d-flex align-items-center gap-2.5">
              <div class="icon-indicator">
                <i class="fas fa-hospital-user"></i>
              </div>
              <div>
                <h6 class="fw-bold text-slate-800 mb-0" style="font-size: 0.95rem;">Jumlah Risk Register per Unit Kerja</h6>
                <small class="text-muted" style="font-size: 0.72rem;">Klik baris unit untuk melihat daftar risiko unit tersebut</small>
              </div>
            </div>

            <div class="d-flex align-items-center gap-2 flex-wrap">
              <div class="input-group input-group-sm" style="width: 210px;">
                <span class="input-group-text bg-white border-end-0 text-muted"><i class="fas fa-search"></i></span>
                <input v-model="unitSearch" type="text" class="form-control border-start-0" placeholder="Cari nama unit..." />
              </div>
              <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2.5 py-1.5" style="font-size: 0.74rem; font-weight: 600;">
                {{ stats.total_unit_terisi || 0 }} / {{ stats.total_unit_rs || 0 }} Unit Mengisi
              </span>
            </div>
          </div>

          <div class="card-body p-0">
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0" style="font-size: 0.84rem;">
                <thead class="table-light">
                  <tr>
                    <th class="ps-3 text-center" style="width: 44px;">No</th>
                    <th class="sortable-th" @click="toggleUnitSort('nama_unit')">
                      Unit Kerja / Ruang <i class="fas ms-1" :class="getUnitSortIcon('nama_unit')"></i>
                    </th>
                    <th class="sortable-th text-nowrap" style="width: 215px;" @click="toggleUnitSort('total')">
                      Jumlah Risiko <i class="fas ms-1" :class="getUnitSortIcon('total')"></i>
                    </th>
                    <th class="text-center text-danger sortable-th text-nowrap" style="width: 86px;" @click="toggleUnitSort('ekstrem')">
                      Ekstrem <i class="fas ms-1" :class="getUnitSortIcon('ekstrem')"></i>
                    </th>
                    <th class="text-center text-warning-emphasis sortable-th text-nowrap" style="width: 80px;" @click="toggleUnitSort('tinggi')">
                      Tinggi <i class="fas ms-1" :class="getUnitSortIcon('tinggi')"></i>
                    </th>
                    <th class="text-center text-success sortable-th text-nowrap" style="width: 82px;" @click="toggleUnitSort('sedang')">
                      Sedang <i class="fas ms-1" :class="getUnitSortIcon('sedang')"></i>
                    </th>
                    <th class="text-center text-info sortable-th text-nowrap" style="width: 82px;" @click="toggleUnitSort('rendah')">
                      Rendah <i class="fas ms-1" :class="getUnitSortIcon('rendah')"></i>
                    </th>
                    <th class="text-center pe-3 sortable-th text-nowrap" style="width: 138px;" @click="toggleUnitSort('belum_sisa')">
                      Sisa Belum Dinilai <i class="fas ms-1" :class="getUnitSortIcon('belum_sisa')"></i>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(u, idx) in filteredByUnit"
                    :key="u.kd_departemen"
                    style="cursor: pointer;"
                    title="Klik untuk melihat daftar risiko unit ini"
                    @click="openUnitRisksModal(u)"
                  >
                    <td class="ps-3 text-center text-muted fw-semibold font-monospace">{{ idx + 1 }}</td>
                    <td>
                      <span class="fw-semibold text-slate-800">{{ u.nama_unit }}</span>
                    </td>
                    <td>
                      <div class="d-flex align-items-center gap-2">
                        <span class="fw-bold font-monospace text-primary" style="min-width: 26px;">{{ u.total }}</span>
                        <div class="progress flex-grow-1" style="height: 7px; background-color: #e2e8f0;">
                          <div
                            class="progress-bar bg-primary rounded-pill"
                            role="progressbar"
                            :style="{ width: getUnitPercent(u.total) + '%' }"
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td class="text-center">
                      <span v-if="u.ekstrem" class="badge bg-danger rounded-pill">{{ u.ekstrem }}</span>
                      <span v-else class="text-muted">-</span>
                    </td>
                    <td class="text-center">
                      <span v-if="u.tinggi" class="badge bg-warning text-dark rounded-pill">{{ u.tinggi }}</span>
                      <span v-else class="text-muted">-</span>
                    </td>
                    <td class="text-center">
                      <span v-if="u.sedang" class="badge bg-success rounded-pill">{{ u.sedang }}</span>
                      <span v-else class="text-muted">-</span>
                    </td>
                    <td class="text-center">
                      <span v-if="u.rendah" class="badge bg-info text-white rounded-pill">{{ u.rendah }}</span>
                      <span v-else class="text-muted">-</span>
                    </td>
                    <td class="text-center pe-3">
                      <span v-if="u.belum_sisa" class="badge bg-secondary-subtle text-secondary border rounded-pill">{{ u.belum_sisa }}</span>
                      <span v-else class="badge bg-success-subtle text-success rounded-pill">Lengkap</span>
                    </td>
                  </tr>
                  <tr v-if="!filteredByUnit.length">
                    <td colspan="8" class="text-center py-4 text-muted small">Belum ada data unit yang mengisi pada filter ini.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Breakdown Daftar Risiko (per Unit atau per Klasifikasi) -->
    <div v-if="unitModal.show" class="unit-modal-backdrop" @click.self="closeUnitModal">
      <div class="unit-modal-dialog bg-white rounded-4 shadow-lg overflow-hidden">
        <!-- Header Light-Modern -->
        <div class="unit-modal-header px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <div class="unit-modal-icon bg-primary-subtle text-primary rounded-3 d-flex align-items-center justify-content-center flex-shrink-0">
              <i class="fas fa-lg" :class="unitModal.mode === 'klasifikasi' ? 'fa-cubes-stacked' : (unitModal.mode === 'matrix' ? 'fa-th' : 'fa-hospital-user')"></i>
            </div>
            <div class="min-w-0">
              <div class="d-flex flex-wrap align-items-center gap-1.5 mb-1">
                <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill" style="font-size: 0.7rem;">
                  {{ unitModal.summary?.total || 0 }} Risiko
                </span>
                <span v-if="unitModal.summary?.ekstrem" class="badge bg-danger rounded-pill" style="font-size: 0.7rem;">
                  Ekstrem: {{ unitModal.summary.ekstrem }}
                </span>
                <span v-if="unitModal.summary?.tinggi" class="badge bg-warning text-dark rounded-pill" style="font-size: 0.7rem;">
                  Tinggi: {{ unitModal.summary.tinggi }}
                </span>
                <span v-if="unitModal.summary?.sedang" class="badge bg-success rounded-pill" style="font-size: 0.7rem;">
                  Sedang: {{ unitModal.summary.sedang }}
                </span>
                <span v-if="unitModal.summary?.rendah" class="badge bg-info text-white rounded-pill" style="font-size: 0.7rem;">
                  Rendah: {{ unitModal.summary.rendah }}
                </span>
              </div>
              <h5 class="mb-0 fw-bold text-slate-800 text-truncate">{{ unitModal.title }}</h5>
            </div>
          </div>

          <div class="d-flex align-items-center gap-2 flex-wrap">
            <select v-model="unitModal.levelFilter" class="form-select form-select-sm" style="width: auto; font-size: 0.78rem;">
              <option value="">Semua Level</option>
              <option value="ekstrem">Ekstrem</option>
              <option value="tinggi">Tinggi</option>
              <option value="sedang">Sedang</option>
              <option value="rendah">Rendah</option>
            </select>
            <div class="input-group input-group-sm" style="width: 210px;">
              <span class="input-group-text bg-white border-end-0 text-muted"><i class="fas fa-search"></i></span>
              <input v-model="unitModal.search" type="text" class="form-control border-start-0" placeholder="Cari risiko / unit..." />
            </div>
            <button type="button" class="unit-modal-close-btn" @click="closeUnitModal" aria-label="Tutup">
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>

        <!-- Body -->
        <div class="unit-modal-body">
          <div v-if="unitModal.loading" class="text-center py-5">
            <div class="spinner-border text-primary" role="status"></div>
            <p class="text-muted small mt-2 mb-0">Memuat breakdown daftar risiko...</p>
          </div>

          <div v-else-if="!filteredUnitModalItems.length" class="text-center py-5 text-muted small">
            <i class="fas fa-inbox fa-2x opacity-25 mb-2 d-block"></i>
            Tidak ada daftar risiko yang cocok.
          </div>

          <div v-else class="table-responsive">
            <table class="table unit-modal-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4 text-center" style="width: 44px;">No</th>
                  <th v-if="unitModal.mode !== 'unit'" style="min-width: 145px;">Unit Kerja</th>
                  <th style="min-width: 260px;">Proses Kerja &amp; Identifikasi Risiko</th>
                  <th v-if="unitModal.mode !== 'klasifikasi'" style="min-width: 150px;">Klasifikasi &amp; Lingkup</th>
                  <th class="text-center text-nowrap" style="width: 110px;">Risiko Awal</th>
                  <th style="min-width: 220px;">Pengendalian &amp; Mitigasi</th>
                  <th class="text-center text-nowrap" style="width: 110px;">Risiko Sisa</th>
                  <th class="pe-4" style="min-width: 140px;">Owner &amp; Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, idx) in filteredUnitModalItems" :key="item.id_risiko">
                  <td class="ps-4 text-center text-muted small fw-semibold font-monospace">{{ idx + 1 }}</td>
                  <td v-if="unitModal.mode !== 'unit'">
                    <div class="fw-bold text-primary small lh-sm">{{ item.departemen?.nama || item.kd_departemen }}</div>
                    <div v-if="unitModal.mode === 'klasifikasi'" class="text-muted mt-1" style="font-size: 0.7rem;">{{ item.ruang_lingkup?.nama_ruang_lingkup }}</div>
                  </td>
                  <td>
                    <div class="fw-bold text-slate-800 small lh-sm mb-1">{{ item.proses_kerja }}</div>
                    <div class="small text-slate-600 lh-sm">{{ item.identifikasi_risiko }}</div>
                    <div v-if="item.sasaran" class="text-muted mt-1" style="font-size: 0.72rem;">
                      <i class="fas fa-bullseye text-primary me-1"></i>{{ item.sasaran }}
                    </div>
                  </td>
                  <td v-if="unitModal.mode !== 'klasifikasi'">
                    <span class="badge bg-light text-slate-700 border mb-1 d-inline-block" style="font-size: 0.7rem;">
                      {{ item.klasifikasi?.nama_klasifikasi }}
                    </span>
                    <div class="text-muted" style="font-size: 0.72rem;">
                      {{ item.ruang_lingkup?.nama_ruang_lingkup }}
                    </div>
                  </td>
                  <td class="text-center">
                    <div class="fw-bold font-monospace small">{{ item.dampak_awal }} × {{ item.frekuensi_awal }} = {{ item.skor_awal }}</div>
                    <span class="badge rounded-pill mt-1" :class="getLevelBadgeClass(item.level_awal)" style="font-size: 0.68rem;">
                      {{ item.level_awal.toUpperCase() }}
                    </span>
                  </td>
                  <td style="font-size: 0.76rem;">
                    <div v-if="item.rekom_avoid"><strong class="text-danger">Avoid:</strong> {{ item.rekom_avoid }}</div>
                    <div v-if="item.rekom_mitigasi"><strong class="text-primary">Mitigasi:</strong> {{ item.rekom_mitigasi }}</div>
                    <div v-if="item.rekom_segregasi"><strong class="text-warning-emphasis">Segregasi:</strong> {{ item.rekom_segregasi }}</div>
                    <div v-if="item.rekom_administrasi"><strong class="text-info-emphasis">Administrasi:</strong> {{ item.rekom_administrasi }}</div>
                    <div v-if="item.rekom_retensi"><strong class="text-secondary">Retensi:</strong> {{ item.rekom_retensi }}</div>
                    <div v-if="item.rekom_transfer"><strong class="text-success">Transfer:</strong> {{ item.rekom_transfer }}</div>
                  </td>
                  <td class="text-center">
                    <template v-if="item.skor_sisa && item.level_sisa">
                      <div class="fw-bold font-monospace small">{{ item.dampak_sisa }} × {{ item.frekuensi_sisa }} = {{ item.skor_sisa }}</div>
                      <span class="badge rounded-pill mt-1" :class="getLevelBadgeClass(item.level_sisa)" style="font-size: 0.68rem;">
                        {{ item.level_sisa.toUpperCase() }}
                      </span>
                    </template>
                    <span v-else class="badge bg-light text-muted border fw-normal" style="font-size: 0.7rem;">Belum dinilai</span>
                  </td>
                  <td class="pe-4 small">
                    <div class="fw-semibold text-slate-800 lh-sm">{{ item.risk_owner?.nama || '-' }}</div>
                    <span class="badge rounded-pill mt-1 bg-secondary-subtle text-secondary border" style="font-size: 0.68rem;">
                      {{ item.status_treatment || 'open' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Footer -->
        <div class="unit-modal-footer px-4 py-2.5 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span class="text-muted small">
            Menampilkan <strong class="text-dark">{{ filteredUnitModalItems.length }}</strong> dari {{ unitModal.items.length }} risiko
          </span>
          <div class="d-flex align-items-center gap-2">
            <button
              v-if="unitModal.mode === 'unit'"
              type="button"
              class="btn btn-sm btn-outline-primary rounded-3 px-3"
              @click="applyUnitFilterFromModal"
            >
              <i class="fas fa-filter me-1"></i>Filter Dashboard ke Unit Ini
            </button>
            <button type="button" class="btn btn-sm btn-light border rounded-3 px-3" @click="closeUnitModal">
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import manajemenRisikoService from '../../services/manajemenRisikoService'

const isLoading = ref(false)
const periodes = ref([])
const departemens = ref([])
const selectedPeriode = ref(null)
const selectedUnit = ref('')
const unitSearch = ref('')
const stats = ref({})

// Sorting Distribusi 11 Klasifikasi Risiko
const klasifikasiSort = reactive({ key: 'default', dir: 'desc' })
const klasifikasiSortPreset = ref('default')

const toggleKlasifikasiSort = (key) => {
  if (klasifikasiSort.key === key) {
    klasifikasiSort.dir = klasifikasiSort.dir === 'desc' ? 'asc' : 'desc'
  } else {
    klasifikasiSort.key = key
    klasifikasiSort.dir = key === 'nama_klasifikasi' ? 'asc' : 'desc'
  }
  if (klasifikasiSort.key === 'total' && klasifikasiSort.dir === 'desc') klasifikasiSortPreset.value = 'total_desc'
  else if (klasifikasiSort.key === 'total' && klasifikasiSort.dir === 'asc') klasifikasiSortPreset.value = 'total_asc'
  else if (klasifikasiSort.key === 'ekstrem' && klasifikasiSort.dir === 'desc') klasifikasiSortPreset.value = 'ekstrem_desc'
  else if (klasifikasiSort.key === 'tinggi' && klasifikasiSort.dir === 'desc') klasifikasiSortPreset.value = 'tinggi_desc'
  else if (klasifikasiSort.key === 'nama_klasifikasi' && klasifikasiSort.dir === 'asc') klasifikasiSortPreset.value = 'nama_asc'
  else klasifikasiSortPreset.value = 'default'
}

const applyKlasifikasiPreset = () => {
  const v = klasifikasiSortPreset.value
  if (v === 'default') { klasifikasiSort.key = 'default'; klasifikasiSort.dir = 'asc' }
  else if (v === 'total_desc') { klasifikasiSort.key = 'total'; klasifikasiSort.dir = 'desc' }
  else if (v === 'total_asc') { klasifikasiSort.key = 'total'; klasifikasiSort.dir = 'asc' }
  else if (v === 'ekstrem_desc') { klasifikasiSort.key = 'ekstrem'; klasifikasiSort.dir = 'desc' }
  else if (v === 'tinggi_desc') { klasifikasiSort.key = 'tinggi'; klasifikasiSort.dir = 'desc' }
  else if (v === 'nama_asc') { klasifikasiSort.key = 'nama_klasifikasi'; klasifikasiSort.dir = 'asc' }
}

const getKlasifikasiSortIcon = (key) => {
  if (klasifikasiSort.key !== key) return 'fa-sort opacity-50'
  return klasifikasiSort.dir === 'asc' ? 'fa-sort-up text-primary' : 'fa-sort-down text-primary'
}

const sortedByKlasifikasi = computed(() => {
  const list = [...(stats.value.by_klasifikasi || [])]
  if (klasifikasiSort.key === 'default') return list
  const { key, dir } = klasifikasiSort
  const mul = dir === 'asc' ? 1 : -1
  return list.sort((a, b) => {
    if (key === 'nama_klasifikasi') {
      return String(a.nama_klasifikasi || '').localeCompare(String(b.nama_klasifikasi || '')) * mul
    }
    const diff = (Number(a[key] || 0) - Number(b[key] || 0)) * mul
    if (diff !== 0) return diff
    return (Number(b.total || 0) - Number(a.total || 0))
  })
})

// Modal Breakdown Daftar Risiko (Unit & Klasifikasi)
const unitModal = reactive({
  show: false,
  loading: false,
  mode: 'unit', // 'unit' | 'klasifikasi'
  title: '',
  summary: null,
  unit: null,
  items: [],
  search: '',
  levelFilter: ''
})

const filteredUnitModalItems = computed(() => {
  const q = (unitModal.search || '').trim().toLowerCase()
  return unitModal.items.filter(item => {
    if (unitModal.levelFilter && item.level_awal !== unitModal.levelFilter) return false
    if (q) {
      const hay = [
        item.departemen?.nama,
        item.proses_kerja,
        item.identifikasi_risiko,
        item.sasaran,
        item.klasifikasi?.nama_klasifikasi,
        item.risk_owner?.nama,
        item.rekom_mitigasi,
        item.rekom_administrasi
      ].filter(Boolean).join(' ').toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const openUnitRisksModal = async (unitObj) => {
  unitModal.mode = 'unit'
  unitModal.title = unitObj.nama_unit
  unitModal.summary = unitObj
  unitModal.unit = unitObj
  unitModal.show = true
  unitModal.loading = true
  unitModal.items = []
  unitModal.search = ''
  unitModal.levelFilter = ''
  try {
    const res = await manajemenRisikoService.getAll({
      id_periode: selectedPeriode.value || undefined,
      kd_departemen: unitObj.kd_departemen,
      sort_by: 'skor_awal_desc'
    })
    if (res.data?.success) {
      unitModal.items = res.data.data || []
    }
  } catch (err) {
    console.error('Failed to load unit risks', err)
  } finally {
    unitModal.loading = false
  }
}

const openKlasifikasiRisksModal = async (klasObj, initialLevel = '') => {
  unitModal.mode = 'klasifikasi'
  unitModal.title = `Klasifikasi: ${klasObj.nama_klasifikasi}`
  unitModal.summary = klasObj
  unitModal.unit = null
  unitModal.show = true
  unitModal.loading = true
  unitModal.items = []
  unitModal.search = ''
  unitModal.levelFilter = initialLevel
  try {
    const res = await manajemenRisikoService.getAll({
      id_periode: selectedPeriode.value || undefined,
      kd_departemen: selectedUnit.value || undefined,
      id_klasifikasi: klasObj.id_klasifikasi,
      sort_by: 'skor_awal_desc'
    })
    if (res.data?.success) {
      unitModal.items = res.data.data || []
    }
  } catch (err) {
    console.error('Failed to load klasifikasi risks', err)
  } finally {
    unitModal.loading = false
  }
}

const openMatrixRisksModal = async (type, d, f) => {
  const count = (type === 'awal' ? stats.value.matrix_awal : stats.value.matrix_sisa)?.[`${d}_${f}`] || 0
  if (!count) return

  const score = d * f
  const labelType = type === 'awal' ? 'Risiko Awal (Inheren)' : 'Risiko Sisa (Residual)'
  unitModal.mode = 'matrix'
  unitModal.title = `${labelType} — D${d} (${getImpactShort(d)}) × F${f} (${getProbShort(f)}) = ${score}`
  unitModal.summary = { total: count }
  unitModal.unit = null
  unitModal.show = true
  unitModal.loading = true
  unitModal.items = []
  unitModal.search = ''
  unitModal.levelFilter = ''

  try {
    const res = await manajemenRisikoService.getAll({
      id_periode: selectedPeriode.value || undefined,
      kd_departemen: selectedUnit.value || undefined,
      sort_by: type === 'awal' ? 'skor_awal_desc' : 'skor_sisa_desc'
    })
    if (res.data?.success) {
      const all = res.data.data || []
      unitModal.items = all.filter(item =>
        type === 'awal'
          ? Number(item.dampak_awal) === d && Number(item.frekuensi_awal) === f
          : Number(item.dampak_sisa) === d && Number(item.frekuensi_sisa) === f
      )
      unitModal.summary = {
        total: unitModal.items.length,
        ekstrem: unitModal.items.filter(i => (type === 'awal' ? i.level_awal : i.level_sisa) === 'ekstrem').length,
        tinggi: unitModal.items.filter(i => (type === 'awal' ? i.level_awal : i.level_sisa) === 'tinggi').length,
        sedang: unitModal.items.filter(i => (type === 'awal' ? i.level_awal : i.level_sisa) === 'sedang').length,
        rendah: unitModal.items.filter(i => (type === 'awal' ? i.level_awal : i.level_sisa) === 'rendah').length
      }
    }
  } catch (err) {
    console.error('Failed to load matrix cell risks', err)
  } finally {
    unitModal.loading = false
  }
}

const closeUnitModal = () => {
  unitModal.show = false
}

const applyUnitFilterFromModal = () => {
  if (!unitModal.unit) return
  selectedUnit.value = unitModal.unit.kd_departemen
  unitModal.show = false
  fetchDashboardData()
}

// Sorting Jumlah Risk Register per Unit Kerja
const unitSort = reactive({ key: 'total', dir: 'desc' })

const toggleUnitSort = (key) => {
  if (unitSort.key === key) {
    unitSort.dir = unitSort.dir === 'desc' ? 'asc' : 'desc'
  } else {
    unitSort.key = key
    unitSort.dir = key === 'nama_unit' ? 'asc' : 'desc'
  }
}

const getUnitSortIcon = (key) => {
  if (unitSort.key !== key) return 'fa-sort opacity-50'
  return unitSort.dir === 'asc' ? 'fa-sort-up text-primary' : 'fa-sort-down text-primary'
}

const filteredByUnit = computed(() => {
  const q = (unitSearch.value || '').trim().toLowerCase()
  const base = (stats.value.by_unit || []).filter(u => {
    if (!q) return true
    return (u.nama_unit || '').toLowerCase().includes(q) ||
      (u.kd_departemen || '').toLowerCase().includes(q)
  })
  const { key, dir } = unitSort
  const mul = dir === 'asc' ? 1 : -1
  return [...base].sort((a, b) => {
    if (key === 'nama_unit') {
      return String(a.nama_unit || '').localeCompare(String(b.nama_unit || '')) * mul
    }
    const diff = (Number(a[key] || 0) - Number(b[key] || 0)) * mul
    if (diff !== 0) return diff
    return (Number(b.total || 0) - Number(a.total || 0)) || String(a.nama_unit || '').localeCompare(String(b.nama_unit || ''))
  })
})

const maxUnitTotal = computed(() => {
  const list = stats.value.by_unit || []
  return list.reduce((m, u) => Math.max(m, Number(u.total || 0)), 1)
})

const getUnitPercent = (total) => {
  return Math.round((Number(total || 0) / maxUnitTotal.value) * 100)
}

const filterByUnitRow = (depId) => {
  selectedUnit.value = selectedUnit.value === depId ? '' : depId
  fetchDashboardData()
}

const getProbShort = (f) => {
  const map = { 1: 'Sgt Jarang', 2: 'Jarang', 3: 'Mungkin', 4: 'Sering', 5: 'Sgt Sering' }
  return map[f] || ''
}

const getImpactShort = (d) => {
  const map = { 1: 'Sgt Rendah', 2: 'Rendah', 3: 'Sedang', 4: 'Tinggi', 5: 'Sgt Tinggi' }
  return map[d] || ''
}

const getCellColorClass = (d, f) => {
  const score = d * f
  if (score >= 15) return 'bg-cell-red'
  if (score >= 8) return 'bg-cell-yellow'
  if (score >= 4) return 'bg-cell-green'
  return 'bg-cell-blue'
}

const getLevelBadgeClass = (lvl) => {
  const map = {
    ekstrem: 'bg-danger text-white',
    tinggi: 'bg-warning text-dark',
    sedang: 'bg-success text-white',
    rendah: 'bg-info text-white'
  }
  return map[lvl] || 'bg-secondary text-white'
}

const reloadData = async () => {
  await fetchMetadata()
  await fetchDashboardData()
}

const fetchMetadata = async () => {
  try {
    const res = await manajemenRisikoService.getMeta()
    if (res.data?.success) {
      periodes.value = res.data.data.periodes || []
      departemens.value = res.data.data.departemens || []
      
      if (!selectedPeriode.value && periodes.value.length) {
        const activeP = periodes.value.find(p => p.status === 'aktif') || periodes.value[0]
        if (activeP) {
          selectedPeriode.value = activeP.id_periode
        }
      }
    }
  } catch (err) {
    console.error('Failed to load metadata', err)
  }
}

const fetchDashboardData = async () => {
  if (!selectedPeriode.value && periodes.value.length) {
    const activeP = periodes.value.find(p => p.status === 'aktif') || periodes.value[0]
    if (activeP) selectedPeriode.value = activeP.id_periode
  }

  isLoading.value = true
  try {
    const params = {
      id_periode: selectedPeriode.value || undefined,
      kd_departemen: selectedUnit.value || undefined
    }
    const res = await manajemenRisikoService.getDashboard(params)
    if (res.data?.success) {
      stats.value = res.data.data
    }
  } catch (err) {
    console.error('Failed to load dashboard data', err)
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  await fetchMetadata()
  await fetchDashboardData()
})
</script>

<style scoped>
.main-bg {
  background-color: #f8fafc;
  min-height: calc(100vh - 60px);
}

.page-title {
  font-size: 1.25rem;
  letter-spacing: -0.01em;
}

.header-select {
  width: auto;
  min-width: 180px;
  font-size: 0.85rem;
  border-radius: 8px;
}

.header-v-select {
  min-width: 200px;
}

.header-v-select :deep(.vs__dropdown-toggle) {
  border-radius: 8px;
  border-color: #e2e8f0;
  min-height: 31px;
  padding: 0 0.35rem;
  font-size: 0.82rem;
}

.header-v-select :deep(.vs__selected) {
  font-size: 0.82rem;
  margin: 2px 2px 0 0;
  padding: 0;
  color: #1e293b;
}

.header-v-select :deep(.vs__search) {
  font-size: 0.82rem;
  margin: 2px 0 0 0;
  padding: 0;
}

.header-v-select :deep(.vs__dropdown-menu) {
  z-index: 1050 !important;
  font-size: 0.82rem;
  border-radius: 8px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e2e8f0;
}

/* Stat Cards */
.stat-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 14px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

.stat-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  flex-shrink: 0;
}

.stat-label {
  font-size: 0.75rem;
  color: #64748b;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  line-height: 1.3;
}

.stat-value {
  font-size: 1.45rem;
  font-weight: 700;
  line-height: 1.2;
}

.stat-sub {
  font-size: 0.72rem;
  display: block;
}

.stat-sisa-badge {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 2px 8px;
}

.stat-status-badge {
  font-size: 0.72rem;
  font-weight: 600;
}

/* Color Tokens */
.bg-blue-light { background-color: #eff6ff; }
.bg-red-light { background-color: #fef2f2; }
.bg-amber-light { background-color: #fffbeb; }
.bg-emerald-light { background-color: #ecfdf5; }
.bg-rose-light { background-color: #fff1f2; }

.text-blue-600 { color: #2563eb; }
.text-red-600 { color: #dc2626; }
.text-amber-600 { color: #d97706; }
.text-emerald-600 { color: #059669; }
.text-rose-600 { color: #e11d48; }
.text-slate-800 { color: #1e293b; }
.text-slate-700 { color: #334155; }
.text-slate-500 { color: #64748b; }

.card-clean {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

.card-clean .card-header,
.card .card-header {
  background: #ffffff !important;
  background-image: none !important;
  color: #1e293b !important;
  padding: 0.875rem 1.15rem !important;
  border-bottom: 1px solid #f1f5f9 !important;
  text-align: left !important;
}

.icon-indicator {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
  flex-shrink: 0;
  background-color: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
}

.badge-clean {
  display: inline-flex;
  align-items: center;
  background-color: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
  font-size: 0.72rem;
  font-weight: 500;
  padding: 0.25rem 0.6rem;
  border-radius: 6px;
  letter-spacing: 0.01em;
}

.card-custom {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
}

/* Matrix 5x5 Grid */
.matrix-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
}

.matrix-y-axis {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  text-align: center;
}

.y-label {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #64748b;
}

.matrix-grid-container {
  flex: 1;
}

.matrix-table {
  border-collapse: separate;
  border-spacing: 3px;
  border: none;
}

.matrix-table th, .matrix-table td {
  border: none !important;
  border-radius: 6px;
  padding: 6px 4px;
}

.axis-header, .prob-header, .impact-header {
  background-color: #f1f5f9;
  font-size: 0.75rem;
  font-weight: 600;
  color: #334155;
}

.matrix-cell {
  position: relative;
  height: 48px;
  vertical-align: middle;
  transition: all 0.15s ease;
  cursor: pointer;
}

.matrix-cell:hover {
  filter: brightness(0.93);
  transform: scale(1.02);
}

.cell-score {
  font-size: 0.72rem;
  opacity: 0.55;
  font-weight: 600;
}

.cell-badge {
  display: inline-block;
  background-color: #0f172a;
  color: #ffffff;
  font-weight: 700;
  font-size: 0.8rem;
  padding: 1px 7px;
  border-radius: 9999px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  margin-top: 2px;
}

/* 4 Matrix Grading Colors */
.bg-cell-blue {
  background-color: #93c5fd !important; /* Biru: Rendah 1-3 */
  color: #1e3a8a;
}
.bg-cell-green {
  background-color: #86efac !important; /* Hijau: Sedang 4-6 */
  color: #14532d;
}
.bg-cell-yellow {
  background-color: #fde047 !important; /* Kuning: Tinggi 8-12 */
  color: #713f12;
}
.bg-cell-red {
  background-color: #fca5a5 !important; /* Merah: Ekstrem 15-25 */
  color: #7f1d1d;
}

.legend-box {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  display: inline-block;
}

.risk-item-card:hover {
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.07);
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.sortable-th {
  cursor: pointer;
  user-select: none;
  transition: background-color 0.15s ease;
}
.sortable-th:hover {
  background-color: #e2e8f0 !important;
}
.clickable-pill {
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.clickable-pill:hover {
  transform: scale(1.15);
  filter: brightness(0.92);
}
.matrix-cell-clickable {
  cursor: pointer;
  transition: transform 0.14s ease, box-shadow 0.14s ease, filter 0.14s ease;
}
.matrix-cell-clickable:hover {
  filter: brightness(0.94);
  box-shadow: inset 0 0 0 2px rgba(15, 23, 42, 0.35);
}
.matrix-cell-clickable:hover .cell-badge {
  transform: scale(1.12);
}

/* Unit Risk List Modal */
.unit-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(4px);
  z-index: 1060;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.unit-modal-dialog {
  width: 100%;
  max-width: 1180px;
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  border: 1px solid #e2e8f0;
  animation: unitModalPop 0.18s ease-out;
}
@keyframes unitModalPop {
  from { opacity: 0; transform: translateY(8px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.unit-modal-header {
  background: linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%);
  border-bottom: 1px solid #e2e8f0;
  flex-shrink: 0;
}
.unit-modal-icon {
  width: 44px;
  height: 44px;
}
.unit-modal-close-btn {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background-color: #ffffff;
  color: #64748b;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}
.unit-modal-close-btn:hover {
  background-color: #fef2f2;
  border-color: #fecaca;
  color: #dc2626;
}
.unit-modal-body {
  flex: 1 1 auto;
  overflow-y: auto;
  background-color: #ffffff;
}
.unit-modal-table thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background-color: #f8fafc;
  color: #64748b;
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding-top: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
}
.unit-modal-table tbody td {
  padding-top: 11px;
  padding-bottom: 11px;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: top;
}
.unit-modal-table tbody tr:hover {
  background-color: #f8fbff;
}
.unit-modal-footer {
  background-color: #f8fafc;
  border-top: 1px solid #e2e8f0;
  flex-shrink: 0;
}

/* Mobile Responsive Polish */
@media (max-width: 767.98px) {
  .page-title {
    font-size: 1.12rem;
  }

  .header-controls {
    width: 100%;
    flex-direction: column;
    align-items: stretch !important;
    gap: 8px !important;
  }

  .header-select {
    width: 100%;
    min-width: 0;
    font-size: 0.82rem;
    padding-top: 0.4rem;
    padding-bottom: 0.4rem;
  }

  .header-unit-group {
    width: 100%;
  }

  .header-v-select {
    flex: 1;
    min-width: 0;
  }

  .header-refresh-btn {
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .header-cta-btn {
    width: 100%;
    padding: 0.45rem 0.75rem;
  }

  .stat-card {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 12px;
    border-radius: 12px;
  }

  .stat-icon {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    font-size: 0.95rem;
  }

  .stat-info {
    width: 100%;
  }

  .stat-label {
    font-size: 0.67rem;
    margin-bottom: 2px;
  }

  .stat-value {
    font-size: 1.3rem;
  }

  .stat-sub {
    font-size: 0.68rem;
    margin-top: 2px;
  }

  .stat-sisa-badge,
  .stat-status-badge {
    font-size: 0.66rem;
    padding: 2px 6px !important;
  }

  .matrix-grid-container {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .matrix-y-axis {
    display: none;
  }

  .matrix-table th,
  .matrix-table td {
    padding: 4px 2px;
  }

  .matrix-cell {
    height: 42px;
    min-width: 44px;
  }

  .unit-modal-backdrop {
    padding: 10px;
  }
}
</style>
