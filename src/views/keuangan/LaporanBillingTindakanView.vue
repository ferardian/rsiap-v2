<template>
  <div class="billing-tindakan-view p-3 p-md-4">
    <!-- Header -->
    <div class="card border-0 shadow-sm rounded-4 mb-4 overflow-hidden">
      <div class="card-body p-4 d-flex flex-wrap justify-content-between align-items-center gap-3 header-gradient">
        <div class="d-flex align-items-center gap-3">
          <div class="header-icon rounded-4 d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary">
            <i class="fas fa-file-invoice-dollar fa-xl"></i>
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <h3 class="page-title mb-0 fw-bold text-dark">Laporan Billing per Kode Tindakan</h3>
              <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2 py-1 fs-8 fw-semibold">
                5 Modul Terpadu
              </span>
            </div>
            <p class="text-muted small mb-0 mt-1">
              Rekapitulasi pendapatan &amp; volume tindakan Rawat Jalan, Rawat Inap, Laboratorium, Radiologi, dan Kamar Operasi
            </p>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2 flex-wrap">
          <button
            class="btn btn-outline-success btn-sm rounded-3 px-3 py-2 fw-semibold shadow-sm"
            @click="exportRekapExcel"
            :disabled="loading || items.length === 0"
          >
            <i class="fas fa-file-excel me-1"></i> Export Excel
          </button>
          <button
            class="btn btn-primary btn-sm rounded-3 px-3 py-2 fw-semibold shadow-sm"
            @click="fetchReport"
            :disabled="loading"
          >
            <i :class="['fas fa-sync-alt me-1', { 'fa-spin': loading }]"></i> Muat Ulang
          </button>
        </div>
      </div>

      <!-- Filter Panel -->
      <div class="card-footer bg-white border-top p-3 px-4">
        <div class="row g-2 align-items-end">
          <!-- Period Presets + Dates -->
          <div class="col-12 col-xl-5">
            <label class="form-label fs-8 fw-bold text-muted mb-1">Periode Tanggal</label>
            <div class="d-flex flex-wrap align-items-center gap-2">
              <div class="btn-group btn-group-sm" role="group">
                <button
                  v-for="p in periodPresets"
                  :key="p.key"
                  type="button"
                  class="btn"
                  :class="activePreset === p.key ? 'btn-primary fw-semibold' : 'btn-outline-secondary'"
                  @click="applyPreset(p.key)"
                >
                  {{ p.label }}
                </button>
              </div>
              <div class="d-flex align-items-center gap-1">
                <input
                  v-model="filters.start_date"
                  type="date"
                  class="form-control form-control-sm"
                  style="width: 132px;"
                  @change="activePreset = 'custom'; fetchReport()"
                />
                <span class="text-muted fs-8">–</span>
                <input
                  v-model="filters.end_date"
                  type="date"
                  class="form-control form-control-sm"
                  style="width: 132px;"
                  @change="activePreset = 'custom'; fetchReport()"
                />
              </div>
            </div>
          </div>

          <!-- Mode Tanggal -->
          <div class="col-6 col-md-4 col-xl-2">
            <label class="form-label fs-8 fw-bold text-muted mb-1">Dasar Tanggal</label>
            <select v-model="filters.date_mode" class="form-select form-select-sm" @change="fetchReport">
              <option value="tindakan">Tgl. Tindakan</option>
              <option value="nota">Tgl. Billing / Nota</option>
            </select>
          </div>

          <!-- Penjamin -->
          <div class="col-6 col-md-4 col-xl-2">
            <label class="form-label fs-8 fw-bold text-muted mb-1">Penjamin / Cara Bayar</label>
            <select v-model="filters.kd_pj" class="form-select form-select-sm" @change="fetchReport">
              <option value="">Semua Penjamin</option>
              <option v-for="pj in penjabList" :key="pj.kd_pj" :value="pj.kd_pj">
                {{ pj.png_jawab }}
              </option>
            </select>
          </div>

          <!-- Status Bayar -->
          <div class="col-12 col-md-4 col-xl-3">
            <label class="form-label fs-8 fw-bold text-muted mb-1">Status Pembayaran</label>
            <select v-model="filters.status_bayar" class="form-select form-select-sm" @change="fetchReport">
              <option value="">Semua Status</option>
              <option value="Sudah Bayar">Sudah Bayar (Lunas)</option>
              <option value="Belum Bayar">Belum Bayar</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- Compact KPI Summary Cards -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm rounded-4 h-100 kpi-card">
          <div class="card-body p-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div class="icon-box-xs bg-primary-soft text-primary"><i class="fas fa-coins"></i></div>
              <span class="badge bg-primary-subtle text-primary rounded-pill fs-9 fw-bold">{{ formatNumber(activeSummary.total_kode) }} Kode</span>
            </div>
            <div class="text-muted text-uppercase fs-9 fw-bold tracking-wider">Total Billing Tindakan</div>
            <div class="fs-5 fw-bold text-dark font-monospace mt-1">Rp {{ formatNumber(activeSummary.total_billing) }}</div>
            <div class="text-muted fs-9 mt-1">{{ filters.date_mode === 'nota' ? 'Berdasarkan Tgl. Nota' : 'Berdasarkan Tgl. Tindakan' }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm rounded-4 h-100 kpi-card">
          <div class="card-body p-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div class="icon-box-xs bg-info-soft text-info"><i class="fas fa-procedures"></i></div>
              <span class="badge bg-info-subtle text-info rounded-pill fs-9 fw-bold">Volume</span>
            </div>
            <div class="text-muted text-uppercase fs-9 fw-bold tracking-wider">Total Transaksi (Qty)</div>
            <div class="fs-5 fw-bold text-dark font-monospace mt-1">{{ formatNumber(activeSummary.total_qty) }} <span class="fs-8 fw-normal text-muted">tindakan</span></div>
            <div class="text-muted fs-9 mt-1">Rata-rata Rp {{ formatNumber(avgPerAction) }} / tindakan</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm rounded-4 h-100 kpi-card">
          <div class="card-body p-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div class="icon-box-xs bg-success-soft text-success"><i class="fas fa-hospital"></i></div>
              <span class="badge bg-success-subtle text-success rounded-pill fs-9 fw-bold">RS &amp; BHP</span>
            </div>
            <div class="text-muted text-uppercase fs-9 fw-bold tracking-wider">Jasa RS, BHP &amp; KSO</div>
            <div class="fs-5 fw-bold text-success font-monospace mt-1">Rp {{ formatNumber(activeSummary.total_jasa_rs + activeSummary.total_bhp + activeSummary.total_kso_manajemen) }}</div>
            <div class="text-muted fs-9 mt-1 text-truncate">RS: {{ formatCompact(activeSummary.total_jasa_rs) }} • BHP: {{ formatCompact(activeSummary.total_bhp) }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm rounded-4 h-100 kpi-card">
          <div class="card-body p-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div class="icon-box-xs bg-warning-soft text-warning"><i class="fas fa-user-md"></i></div>
              <span class="badge bg-warning-subtle text-warning rounded-pill fs-9 fw-bold">Jasa Medis</span>
            </div>
            <div class="text-muted text-uppercase fs-9 fw-bold tracking-wider">Jasa Dokter &amp; Tim</div>
            <div class="fs-5 fw-bold text-dark font-monospace mt-1">Rp {{ formatNumber(activeSummary.total_jasa_dokter + activeSummary.total_jasa_petugas) }}</div>
            <div class="text-muted fs-9 mt-1 text-truncate">Dokter: {{ formatCompact(activeSummary.total_jasa_dokter) }} • Tim: {{ formatCompact(activeSummary.total_jasa_petugas) }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Table Card with Modern Pill Module Tabs -->
    <div class="card border-0 shadow-sm rounded-4">
      <div class="card-header bg-white border-bottom rounded-top-4 px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div class="d-flex flex-wrap align-items-center gap-2" role="tablist">
          <button
            v-for="tab in modulTabs"
            :key="tab.key"
            type="button"
            class="modul-pill-btn d-inline-flex align-items-center gap-2 text-nowrap"
            :class="{ 'is-active': filters.modul === tab.key }"
            @click="selectModul(tab.key)"
          >
            <i :class="['fas', tab.icon]"></i>
            <span>{{ tab.label }}</span>
            <span class="modul-pill-badge font-monospace">
              {{ formatNumber(tab.key === 'all' ? summary.total_qty : (summary.per_modul?.[tab.key]?.qty || 0)) }}
            </span>
          </button>
        </div>

        <div class="form-check form-switch mb-0 d-flex align-items-center gap-2">
          <input id="toggleRincian" v-model="showKomponen" class="form-check-input" type="checkbox" />
          <label for="toggleRincian" class="form-check-label fs-8 fw-semibold text-muted cursor-pointer text-nowrap">
            Rincian Komponen Tarif
          </label>
        </div>
      </div>

      <!-- Per-Tab Filter Bar (Master Tindakan & Quick Search) -->
      <div class="tab-filter-bar px-4 py-3">
        <div class="row g-2 align-items-end">
          <div class="col-12 col-lg-8">
            <div class="d-flex justify-content-between align-items-center mb-1">
              <label class="form-label fs-8 fw-bold text-muted mb-0">
                Filter Kode / Master Tindakan
                <span class="badge bg-primary-subtle text-primary rounded-pill ms-1 fw-semibold">{{ activeModulLabel }}</span>
              </label>
              <button
                v-if="currentTabKodes.length > 0"
                type="button"
                class="btn btn-link btn-sm p-0 text-decoration-none fs-9 fw-semibold text-danger"
                @click="currentTabKodes = []"
              >
                <i class="fas fa-times-circle me-1"></i>Reset ({{ currentTabKodes.length }})
              </button>
            </div>
            <v-select
              v-model="currentTabKodes"
              :options="filteredMasterOptions"
              :reduce="opt => opt.key"
              label="label"
              multiple
              :placeholder="`Ketik kode atau nama tindakan ${activeModulLabel.toLowerCase()}...`"
              class="billing-vselect"
            />
          </div>

          <div class="col-12 col-lg-4">
            <label class="form-label fs-8 fw-bold text-muted mb-1">Cari Cepat di Tab {{ activeModulLabel }}</label>
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-white border-end-0 text-muted"><i class="fas fa-search"></i></span>
              <input
                v-model="quickSearch"
                type="text"
                class="form-control border-start-0"
                :placeholder="`Cari di ${activeModulLabel.toLowerCase()}...`"
              />
              <button v-if="quickSearch" class="btn btn-outline-secondary" @click="quickSearch = ''">
                <i class="fas fa-times"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="card-body p-0">
        <!-- Loading State -->
        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border text-primary" role="status"></div>
          <p class="text-muted small mt-2 mb-0">Menghitung rekap billing per kode tindakan...</p>
        </div>

        <!-- Empty State -->
        <div v-else-if="displayedItems.length === 0" class="text-center py-5 text-muted">
          <i class="fas fa-folder-open fa-3x opacity-25 mb-3"></i>
          <p class="mb-0 fw-semibold">Tidak ada data tindakan pada periode &amp; filter yang dipilih.</p>
        </div>

        <!-- Data Table -->
        <div v-else class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light small text-uppercase text-muted">
              <tr>
                <th class="ps-4 py-3" style="width: 48px;">No</th>
                <th class="py-3">Kode</th>
                <th class="py-3">Nama Tindakan</th>
                <th v-if="filters.modul === 'all'" class="py-3">Modul</th>
                <th class="py-3 text-center">Qty</th>
                <th v-if="showKomponen" class="py-3 text-end">Jasa RS</th>
                <th v-if="showKomponen" class="py-3 text-end">BHP</th>
                <th v-if="showKomponen" class="py-3 text-end">Jasa Dokter</th>
                <th v-if="showKomponen" class="py-3 text-end">Jasa Tim/Pr</th>
                <th v-if="showKomponen" class="py-3 text-end">KSO &amp; Mnj</th>
                <th class="py-3 text-end">Total Billing</th>
                <th class="pe-4 py-3 text-center" style="width: 105px;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, idx) in displayedItems" :key="`${item.modul}-${item.kode}`">
                <td class="ps-4 text-muted small fw-semibold">{{ idx + 1 }}</td>
                <td class="font-monospace small fw-bold text-primary text-nowrap">{{ item.kode }}</td>
                <td>
                  <div class="fw-semibold text-dark small lh-sm">{{ item.nama }}</div>
                  <div v-if="item.kategori || item.kelas" class="text-muted fs-9 mt-1">
                    <span v-if="item.kategori">{{ item.kategori }}</span>
                    <span v-if="item.kategori && item.kelas" class="mx-1 opacity-50">•</span>
                    <span v-if="item.kelas">{{ item.kelas }}</span>
                  </div>
                </td>
                <td v-if="filters.modul === 'all'">
                  <span class="badge rounded-pill px-2 py-1 fs-9 fw-semibold" :class="getModulBadgeClass(item.modul)">
                    {{ item.modul_label }}
                  </span>
                </td>
                <td class="text-center font-monospace fw-bold">{{ formatNumber(item.qty) }}</td>
                <td v-if="showKomponen" class="text-end font-monospace small text-muted">{{ formatNumber(item.jasa_rs) }}</td>
                <td v-if="showKomponen" class="text-end font-monospace small text-muted">{{ formatNumber(item.bhp) }}</td>
                <td v-if="showKomponen" class="text-end font-monospace small text-muted">{{ formatNumber(item.jasa_dokter) }}</td>
                <td v-if="showKomponen" class="text-end font-monospace small text-muted">{{ formatNumber(item.jasa_petugas) }}</td>
                <td v-if="showKomponen" class="text-end font-monospace small text-muted">{{ formatNumber(item.kso_manajemen) }}</td>
                <td class="text-end font-monospace fw-bold text-dark text-nowrap">Rp {{ formatNumber(item.total_billing) }}</td>
                <td class="pe-4 text-center">
                  <button
                    class="btn btn-sm btn-outline-primary rounded-3 px-2 py-1 fs-8 fw-semibold text-nowrap"
                    @click="openDetailModal(item)"
                  >
                    <i class="fas fa-list-ul me-1"></i> Detail
                  </button>
                </td>
              </tr>
            </tbody>
            <tfoot class="table-light fw-bold">
              <tr>
                <td :colspan="filters.modul === 'all' ? 4 : 3" class="ps-4 py-3 text-end text-uppercase small">Grand Total</td>
                <td class="text-center font-monospace">{{ formatNumber(displayedTotals.qty) }}</td>
                <td v-if="showKomponen" class="text-end font-monospace small">{{ formatNumber(displayedTotals.jasa_rs) }}</td>
                <td v-if="showKomponen" class="text-end font-monospace small">{{ formatNumber(displayedTotals.bhp) }}</td>
                <td v-if="showKomponen" class="text-end font-monospace small">{{ formatNumber(displayedTotals.jasa_dokter) }}</td>
                <td v-if="showKomponen" class="text-end font-monospace small">{{ formatNumber(displayedTotals.jasa_petugas) }}</td>
                <td v-if="showKomponen" class="text-end font-monospace small">{{ formatNumber(displayedTotals.kso_manajemen) }}</td>
                <td class="text-end font-monospace text-primary text-nowrap">Rp {{ formatNumber(displayedTotals.total_billing) }}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>

    <!-- Drill-Down Modal Detail Pasien -->
    <div v-if="detailModal.show" class="modal-backdrop-custom" @click.self="closeDetailModal">
      <div class="modal-dialog-custom bg-white rounded-4 shadow-lg overflow-hidden">
        <!-- Modal Header (Light Modern Tone) -->
        <div class="detail-modal-header px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <div class="detail-header-icon bg-primary-soft text-primary rounded-3 d-flex align-items-center justify-content-center flex-shrink-0">
              <i class="fas fa-receipt fa-lg"></i>
            </div>
            <div class="min-w-0">
              <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                <span class="detail-code-badge font-monospace fw-bold">{{ detailModal.item?.kode }}</span>
                <span class="badge rounded-pill px-2 py-1 fs-9 fw-semibold" :class="getModulBadgeClass(detailModal.item?.modul)">
                  {{ detailModal.item?.modul_label }}
                </span>
                <span
                  v-if="detailModal.item?.kategori || detailModal.item?.kelas"
                  class="penjamin-pill"
                >
                  {{ [detailModal.item?.kategori, detailModal.item?.kelas].filter(Boolean).join(' • ') }}
                </span>
                <span class="text-muted fs-9 d-none d-sm-inline">
                  <i class="far fa-calendar-alt me-1"></i>{{ filters.start_date }} s/d {{ filters.end_date }}
                </span>
              </div>
              <h5 class="mb-0 fw-bold text-dark text-truncate" :title="detailModal.item?.nama">
                {{ detailModal.item?.nama }}
              </h5>
            </div>
          </div>

          <div class="d-flex align-items-center gap-2 flex-shrink-0">
            <div class="d-none d-lg-flex align-items-center gap-2 me-2">
              <div class="detail-stat-chip">
                <span class="text-muted fs-9">Qty</span>
                <span class="fw-bold font-monospace text-dark ms-1">{{ formatNumber(detailModal.item?.qty) }}</span>
              </div>
              <div class="detail-stat-chip detail-stat-chip-primary">
                <span class="text-primary fs-9">Total</span>
                <span class="fw-bold font-monospace text-primary ms-1">Rp {{ formatNumber(detailModal.item?.total_billing) }}</span>
              </div>
            </div>
            <button
              class="btn btn-sm btn-export-detail rounded-3 px-3 py-2 fw-semibold"
              @click="exportDetailExcel"
              :disabled="detailModal.loading || detailModal.rows.length === 0"
            >
              <i class="fas fa-file-excel me-1"></i> Export
            </button>
            <button
              type="button"
              class="modal-close-btn"
              @click="closeDetailModal"
              aria-label="Tutup"
            >
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>

        <!-- Modal Body -->
        <div class="detail-modal-body">
          <div v-if="detailModal.loading" class="text-center py-5">
            <div class="spinner-border text-primary" role="status"></div>
            <p class="text-muted small mt-2 mb-0">Memuat rincian transaksi pasien...</p>
          </div>

          <div v-else-if="detailModal.rows.length === 0" class="text-center py-5">
            <div class="icon-box-xs bg-light text-muted mx-auto mb-2" style="width: 48px; height: 48px; font-size: 1.2rem;">
              <i class="fas fa-inbox"></i>
            </div>
            <p class="text-muted small mb-0">Tidak ada data transaksi pasien pada periode ini.</p>
          </div>

          <div v-else class="table-responsive">
            <table class="table detail-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4" style="width: 52px;">No</th>
                  <th>Pasien &amp; No. Rawat</th>
                  <th>Tgl. Tindakan</th>
                  <th>Tgl. Nota</th>
                  <th>Pelaksana</th>
                  <th>Penjamin</th>
                  <th class="text-center">Status</th>
                  <th class="text-end pe-4">Nominal</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(r, i) in detailModal.rows" :key="`${r.no_rawat}-${r.tgl_tindakan}-${r.jam_tindakan}-${i}`">
                  <td class="ps-4 text-muted small fw-semibold font-monospace">
                    {{ (detailModal.page - 1) * detailModal.perPage + i + 1 }}
                  </td>
                  <td>
                    <div class="fw-semibold text-dark small lh-sm">{{ r.nm_pasien }}</div>
                    <div class="font-monospace fs-9 text-muted mt-1">
                      {{ r.no_rawat }} <span class="mx-1 opacity-50">•</span> RM {{ r.no_rkm_medis }}
                    </div>
                  </td>
                  <td class="text-nowrap">
                    <div class="small font-monospace text-dark fw-medium">{{ r.tgl_tindakan }}</div>
                    <div class="fs-9 font-monospace text-muted">{{ (r.jam_tindakan || '').slice(0, 5) }} WIB</div>
                  </td>
                  <td class="small font-monospace text-nowrap">
                    <span v-if="r.tgl_nota" class="text-dark">{{ r.tgl_nota }}</span>
                    <span v-else class="text-muted opacity-50">—</span>
                  </td>
                  <td class="small text-dark">{{ r.pelaksana }}</td>
                  <td>
                    <span class="penjamin-pill">{{ r.penjamin }}</span>
                  </td>
                  <td class="text-center text-nowrap">
                    <span
                      class="status-pill"
                      :class="r.status_bayar === 'Sudah Bayar' ? 'status-paid' : 'status-unpaid'"
                    >
                      <span class="status-dot"></span>
                      {{ r.status_bayar }}
                    </span>
                  </td>
                  <td class="text-end pe-4 font-monospace fw-bold text-dark text-nowrap">
                    Rp {{ formatNumber(r.total_billing) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Modal Footer & Pagination -->
        <div class="detail-modal-footer px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div class="d-flex flex-wrap align-items-center gap-3">
            <span class="text-muted small">
              Menampilkan
              <strong class="text-dark">{{ formatNumber(detailRangeStart) }}–{{ formatNumber(detailRangeEnd) }}</strong>
              dari
              <strong class="text-dark">{{ formatNumber(detailModal.total) }}</strong>
              transaksi
            </span>
            <div class="d-flex align-items-center gap-2">
              <label class="text-muted fs-9 mb-0">Baris:</label>
              <select
                v-model.number="detailModal.perPage"
                class="form-select form-select-sm detail-perpage-select"
                :disabled="detailModal.loading"
                @change="changeDetailPerPage"
              >
                <option :value="20">20</option>
                <option :value="50">50</option>
                <option :value="100">100</option>
              </select>
            </div>
          </div>

          <nav v-if="detailModal.lastPage > 1" aria-label="Navigasi halaman detail">
            <ul class="custom-pagination mb-0">
              <li>
                <button
                  type="button"
                  class="page-btn"
                  title="Halaman sebelumnya"
                  :disabled="detailModal.page <= 1 || detailModal.loading"
                  @click="changeDetailPage(detailModal.page - 1)"
                >
                  <i class="fas fa-chevron-left"></i>
                </button>
              </li>

              <li v-for="(p, idx) in detailPageNumbers" :key="`p-${p}-${idx}`">
                <span v-if="p === '...'" class="page-ellipsis">…</span>
                <button
                  v-else
                  type="button"
                  class="page-btn"
                  :class="{ 'is-active': p === detailModal.page }"
                  :disabled="detailModal.loading"
                  @click="changeDetailPage(p)"
                >
                  {{ p }}
                </button>
              </li>

              <li>
                <button
                  type="button"
                  class="page-btn"
                  title="Halaman berikutnya"
                  :disabled="detailModal.page >= detailModal.lastPage || detailModal.loading"
                  @click="changeDetailPage(detailModal.page + 1)"
                >
                  <i class="fas fa-chevron-right"></i>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import * as XLSX from 'xlsx'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import laporanBillingTindakanService from '@/services/laporanBillingTindakanService'

const toast = useToast()

const formatDateIso = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const today = new Date()
const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)

const loading = ref(false)
const showKomponen = ref(true)
const quickSearch = ref('')
const activePreset = ref('month')

const periodPresets = [
  { key: 'today', label: 'Hari Ini' },
  { key: '7d', label: '7 Hari' },
  { key: 'month', label: 'Bulan Ini' },
  { key: 'prev_month', label: 'Bulan Lalu' }
]

const modulTabs = [
  { key: 'all', label: 'Semua Modul', icon: 'fa-layer-group' },
  { key: 'ralan', label: 'Rawat Jalan', icon: 'fa-walking' },
  { key: 'ranap', label: 'Rawat Inap', icon: 'fa-bed' },
  { key: 'lab', label: 'Laboratorium', icon: 'fa-microscope' },
  { key: 'radiologi', label: 'Radiologi', icon: 'fa-x-ray' },
  { key: 'operasi', label: 'Kamar Operasi', icon: 'fa-procedures' }
]

const filters = reactive({
  start_date: formatDateIso(firstOfMonth),
  end_date: formatDateIso(today),
  date_mode: 'tindakan',
  modul: 'all',
  kd_pj: '',
  status_bayar: ''
})

const tabSelectedKodes = reactive({
  all: [],
  ralan: [],
  ranap: [],
  lab: [],
  radiologi: [],
  operasi: []
})

const currentTabKodes = computed({
  get: () => tabSelectedKodes[filters.modul] || [],
  set: (val) => {
    tabSelectedKodes[filters.modul] = val || []
  }
})

const activeModulLabel = computed(() => {
  const found = modulTabs.find(t => t.key === filters.modul)
  return found ? found.label : 'Semua Modul'
})

const masterTindakan = ref([])
const penjabList = ref([])
const items = ref([])
const summary = ref({
  total_billing: 0,
  total_qty: 0,
  total_kode: 0,
  total_jasa_rs: 0,
  total_bhp: 0,
  total_jasa_dokter: 0,
  total_jasa_petugas: 0,
  total_kso_manajemen: 0,
  per_modul: {}
})

const detailModal = reactive({
  show: false,
  loading: false,
  item: null,
  rows: [],
  total: 0,
  page: 1,
  lastPage: 1,
  perPage: 20
})

const filteredMasterOptions = computed(() => {
  const list = filters.modul === 'all'
    ? masterTindakan.value
    : masterTindakan.value.filter(t => t.modul === filters.modul)
  return list.map(t => {
    const meta = [t.kategori, t.kelas].filter(Boolean).join(' • ')
    const metaText = meta ? ` — ${meta}` : ''
    const modulText = filters.modul === 'all' ? ` (${t.modul_label})` : ''
    return {
      key: `${t.modul}::${t.kode}`,
      kode: t.kode,
      label: `[${t.kode}] ${t.nama}${metaText}${modulText}`
    }
  })
})

const activeItemsByTabAndKode = computed(() => {
  const byModul = filters.modul === 'all'
    ? items.value
    : items.value.filter(i => i.modul === filters.modul)
  const selected = currentTabKodes.value
  if (!selected || selected.length === 0) return byModul
  const set = new Set(selected)
  return byModul.filter(i => set.has(`${i.modul}::${i.kode}`))
})

const displayedItems = computed(() => {
  const base = activeItemsByTabAndKode.value
  const q = quickSearch.value.trim().toLowerCase()
  if (!q) return base
  return base.filter(i =>
    (i.kode || '').toLowerCase().includes(q) ||
    (i.nama || '').toLowerCase().includes(q) ||
    (i.kategori || '').toLowerCase().includes(q) ||
    (i.kelas || '').toLowerCase().includes(q) ||
    (i.modul_label || '').toLowerCase().includes(q)
  )
})

const activeSummary = computed(() => {
  return activeItemsByTabAndKode.value.reduce((acc, i) => {
    acc.total_kode += 1
    acc.total_qty += Number(i.qty || 0)
    acc.total_jasa_rs += Number(i.jasa_rs || 0)
    acc.total_bhp += Number(i.bhp || 0)
    acc.total_jasa_dokter += Number(i.jasa_dokter || 0)
    acc.total_jasa_petugas += Number(i.jasa_petugas || 0)
    acc.total_kso_manajemen += Number(i.kso_manajemen || 0)
    acc.total_billing += Number(i.total_billing || 0)
    return acc
  }, {
    total_kode: 0,
    total_qty: 0,
    total_jasa_rs: 0,
    total_bhp: 0,
    total_jasa_dokter: 0,
    total_jasa_petugas: 0,
    total_kso_manajemen: 0,
    total_billing: 0
  })
})

const displayedTotals = computed(() => {
  return displayedItems.value.reduce((acc, i) => {
    acc.qty += Number(i.qty || 0)
    acc.jasa_rs += Number(i.jasa_rs || 0)
    acc.bhp += Number(i.bhp || 0)
    acc.jasa_dokter += Number(i.jasa_dokter || 0)
    acc.jasa_petugas += Number(i.jasa_petugas || 0)
    acc.kso_manajemen += Number(i.kso_manajemen || 0)
    acc.total_billing += Number(i.total_billing || 0)
    return acc
  }, { qty: 0, jasa_rs: 0, bhp: 0, jasa_dokter: 0, jasa_petugas: 0, kso_manajemen: 0, total_billing: 0 })
})

const avgPerAction = computed(() => {
  if (!activeSummary.value.total_qty) return 0
  return Math.round(activeSummary.value.total_billing / activeSummary.value.total_qty)
})

const applyPreset = (key) => {
  activePreset.value = key
  const now = new Date()
  if (key === 'today') {
    filters.start_date = formatDateIso(now)
    filters.end_date = formatDateIso(now)
  } else if (key === '7d') {
    const start = new Date(now)
    start.setDate(start.getDate() - 7)
    filters.start_date = formatDateIso(start)
    filters.end_date = formatDateIso(now)
  } else if (key === 'month') {
    filters.start_date = formatDateIso(new Date(now.getFullYear(), now.getMonth(), 1))
    filters.end_date = formatDateIso(now)
  } else if (key === 'prev_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const end = new Date(now.getFullYear(), now.getMonth(), 0)
    filters.start_date = formatDateIso(start)
    filters.end_date = formatDateIso(end)
  }
  fetchReport()
}

const selectModul = (modulKey) => {
  filters.modul = modulKey
}

const fetchMaster = async () => {
  try {
    const res = await laporanBillingTindakanService.getMaster({ modul: 'all' })
    if (res.data?.success) {
      masterTindakan.value = res.data.data.tindakan || []
      penjabList.value = res.data.data.penjab || []
    }
  } catch (err) {
    console.error('Gagal memuat master tindakan:', err)
  }
}

const fetchReport = async () => {
  loading.value = true
  try {
    const params = {
      start_date: filters.start_date,
      end_date: filters.end_date,
      date_mode: filters.date_mode,
      modul: 'all',
      kd_pj: filters.kd_pj,
      status_bayar: filters.status_bayar
    }

    const res = await laporanBillingTindakanService.getSummary(params)
    if (res.data?.success) {
      summary.value = res.data.data.summary
      items.value = res.data.data.items || []
    }
  } catch (err) {
    console.error('Gagal memuat laporan billing tindakan:', err)
    toast.error('Gagal memuat data laporan billing tindakan')
  } finally {
    loading.value = false
  }
}

const openDetailModal = (item) => {
  detailModal.item = item
  detailModal.show = true
  detailModal.page = 1
  fetchDetail()
}

const closeDetailModal = () => {
  detailModal.show = false
}

const changeDetailPage = (p) => {
  if (p < 1 || p > detailModal.lastPage || p === detailModal.page) return
  detailModal.page = p
  fetchDetail()
}

const changeDetailPerPage = () => {
  detailModal.page = 1
  fetchDetail()
}

const detailRangeStart = computed(() => {
  if (!detailModal.total) return 0
  return (detailModal.page - 1) * detailModal.perPage + 1
})

const detailRangeEnd = computed(() => {
  if (!detailModal.total) return 0
  return Math.min(detailModal.page * detailModal.perPage, detailModal.total)
})

const detailPageNumbers = computed(() => {
  const total = detailModal.lastPage || 1
  const current = detailModal.page || 1
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) pages.push('...')
  for (let i = start; i <= end; i++) pages.push(i)
  if (end < total - 1) pages.push('...')
  pages.push(total)
  return pages
})

const fetchDetail = async () => {
  if (!detailModal.item) return
  detailModal.loading = true
  try {
    const res = await laporanBillingTindakanService.getDetail({
      modul: detailModal.item.modul,
      kode: detailModal.item.kode,
      start_date: filters.start_date,
      end_date: filters.end_date,
      date_mode: filters.date_mode,
      kd_pj: filters.kd_pj,
      status_bayar: filters.status_bayar,
      page: detailModal.page,
      limit: detailModal.perPage
    })
    if (res.data?.success) {
      const d = res.data.data
      detailModal.rows = d.data || []
      detailModal.total = d.total || 0
      detailModal.lastPage = d.last_page || 1
    }
  } catch (err) {
    console.error('Gagal memuat detail transaksi:', err)
    toast.error('Gagal memuat detail transaksi pasien')
  } finally {
    detailModal.loading = false
  }
}

const exportRekapExcel = () => {
  const rows = displayedItems.value.map((i, idx) => ({
    No: idx + 1,
    Modul: i.modul_label,
    'Kode Tindakan': i.kode,
    'Nama Tindakan': i.nama,
    Qty: i.qty,
    'Jasa RS': i.jasa_rs,
    BHP: i.bhp,
    'Jasa Dokter': i.jasa_dokter,
    'Jasa Tim/Paramedis': i.jasa_petugas,
    'KSO & Manajemen': i.kso_manajemen,
    'Total Billing': i.total_billing
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap_Billing_Tindakan')
  XLSX.writeFile(wb, `Laporan_Billing_Tindakan_${filters.start_date}_${filters.end_date}.xlsx`)
  toast.success('File Excel rekap berhasil diunduh')
}

const exportDetailExcel = () => {
  const rows = detailModal.rows.map((r, idx) => ({
    No: (detailModal.page - 1) * detailModal.perPage + idx + 1,
    'No. Rawat': r.no_rawat,
    'No. RM': r.no_rkm_medis,
    'Nama Pasien': r.nm_pasien,
    'Tgl. Tindakan': `${r.tgl_tindakan} ${r.jam_tindakan || ''}`.trim(),
    'Tgl. Nota': r.tgl_nota || '-',
    Pelaksana: r.pelaksana,
    Penjamin: r.penjamin,
    'Status Bayar': r.status_bayar,
    'Total Billing': r.total_billing
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Detail_Pasien')
  XLSX.writeFile(wb, `Detail_${detailModal.item?.kode}_${filters.start_date}_${filters.end_date}.xlsx`)
}

const formatNumber = (v) => Number(v || 0).toLocaleString('id-ID')

const formatCompact = (v) => {
  const n = Number(v || 0)
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1)}M`
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1)}Jt`
  if (n >= 1_000) return `Rp ${Math.round(n / 1_000)}Rb`
  return `Rp ${n}`
}

const getModulBadgeClass = (modul) => {
  switch (modul) {
    case 'ralan': return 'bg-primary-subtle text-primary'
    case 'ranap': return 'bg-info-subtle text-info'
    case 'lab': return 'bg-purple-soft text-purple'
    case 'radiologi': return 'bg-warning-subtle text-warning'
    case 'operasi': return 'bg-danger-subtle text-danger'
    default: return 'bg-light text-secondary'
  }
}

onMounted(() => {
  fetchMaster()
  fetchReport()
})
</script>

<style scoped>
.billing-tindakan-view {
  background-color: #f8fafc;
  min-height: 100vh;
}
.header-gradient {
  background: linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%);
}
.header-icon {
  width: 50px;
  height: 50px;
}
.page-title {
  font-size: 1.3rem;
  letter-spacing: -0.02em;
}
.kpi-card {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.kpi-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 0.5rem 1.25rem rgba(15, 23, 42, 0.08) !important;
}
.icon-box-xs {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
}
.bg-primary-soft { background-color: rgba(13, 110, 253, 0.1); }
.bg-success-soft { background-color: rgba(25, 135, 84, 0.1); }
.bg-info-soft { background-color: rgba(13, 202, 240, 0.12); }
.bg-warning-soft { background-color: rgba(255, 193, 7, 0.15); }
.bg-purple-soft { background-color: rgba(111, 66, 193, 0.12); }
.text-purple { color: #6f42c1; }
.fs-8 { font-size: 0.78rem; }
.fs-9 { font-size: 0.7rem; }
.tracking-wider { letter-spacing: 0.05em; }
.cursor-pointer { cursor: pointer; }

.modul-pill-btn {
  border: 1px solid #e2e8f0;
  background-color: #f8fafc;
  color: #475569;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 999px;
  transition: all 0.18s ease;
}
.modul-pill-btn:hover {
  background-color: #eff6ff;
  border-color: #bfdbfe;
  color: #1d4ed8;
}
.modul-pill-btn.is-active {
  background-color: #0d6efd;
  border-color: #0d6efd;
  color: #ffffff;
  box-shadow: 0 3px 10px rgba(13, 110, 253, 0.25);
}
.modul-pill-badge {
  font-size: 0.7rem;
  padding: 1px 7px;
  border-radius: 999px;
  background-color: #ffffff;
  color: #475569;
  border: 1px solid #e2e8f0;
}
.modul-pill-btn.is-active .modul-pill-badge {
  background-color: rgba(255, 255, 255, 0.22);
  color: #ffffff;
  border-color: transparent;
}

.tab-filter-bar {
  background-color: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.billing-vselect :deep(.vs__dropdown-toggle) {
  background-color: #ffffff;
  border-color: #dee2e6;
  border-radius: 0.375rem;
  min-height: 31px;
  padding: 1px 4px;
  font-size: 0.82rem;
}
.billing-vselect :deep(.vs__dropdown-menu) {
  font-size: 0.82rem;
  max-height: 260px;
  z-index: 1050;
}
.modal-backdrop-custom {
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
.modal-dialog-custom {
  width: 100%;
  max-width: 1120px;
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  border: 1px solid #e2e8f0;
  animation: modalPopIn 0.18s ease-out;
}
@keyframes modalPopIn {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
.detail-modal-header {
  background: linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%);
  border-bottom: 1px solid #e2e8f0;
  flex-shrink: 0;
}
.detail-header-icon {
  width: 44px;
  height: 44px;
}
.detail-code-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.72rem;
  background-color: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}
.detail-stat-chip {
  display: inline-flex;
  align-items: center;
  padding: 5px 11px;
  border-radius: 10px;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  font-size: 0.8rem;
}
.detail-stat-chip-primary {
  background-color: #eff6ff;
  border-color: #bfdbfe;
}
.btn-export-detail {
  background-color: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
  font-size: 0.8rem;
  transition: all 0.15s ease;
}
.btn-export-detail:hover:not(:disabled) {
  background-color: #059669;
  color: #ffffff;
  border-color: #059669;
}
.modal-close-btn {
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
.modal-close-btn:hover {
  background-color: #fef2f2;
  border-color: #fecaca;
  color: #dc2626;
}
.detail-modal-body {
  flex: 1 1 auto;
  overflow-y: auto;
  background-color: #ffffff;
}
.detail-table thead th {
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
.detail-table tbody td {
  padding-top: 11px;
  padding-bottom: 11px;
  border-bottom: 1px solid #f1f5f9;
}
.detail-table tbody tr:hover {
  background-color: #f8fbff;
}
.penjamin-pill {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 6px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #334155;
  font-size: 0.72rem;
  font-weight: 600;
  white-space: nowrap;
}
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
}
.status-pill .status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.status-paid {
  background-color: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}
.status-paid .status-dot {
  background-color: #10b981;
}
.status-unpaid {
  background-color: #fffbeb;
  color: #b45309;
  border: 1px solid #fde68a;
}
.status-unpaid .status-dot {
  background-color: #f59e0b;
}
.detail-modal-footer {
  background-color: #f8fafc;
  border-top: 1px solid #e2e8f0;
  flex-shrink: 0;
}
.detail-perpage-select {
  width: auto;
  min-width: 68px;
  border-radius: 8px;
  border-color: #cbd5e1;
  font-size: 0.78rem;
  font-weight: 600;
  color: #334155;
  padding-top: 4px;
  padding-bottom: 4px;
}
.custom-pagination {
  display: flex;
  align-items: center;
  gap: 5px;
  list-style: none;
  padding: 0;
}
.custom-pagination .page-btn {
  min-width: 32px;
  height: 32px;
  padding: 0 9px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background-color: #ffffff;
  color: #475569;
  font-size: 0.8rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}
.custom-pagination .page-btn:hover:not(:disabled):not(.is-active) {
  background-color: #eff6ff;
  border-color: #bfdbfe;
  color: #1d4ed8;
}
.custom-pagination .page-btn.is-active {
  background-color: #0d6efd;
  border-color: #0d6efd;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(13, 110, 253, 0.28);
}
.custom-pagination .page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.custom-pagination .page-ellipsis {
  min-width: 24px;
  text-align: center;
  color: #94a3b8;
  font-weight: 600;
  font-size: 0.85rem;
}
</style>
