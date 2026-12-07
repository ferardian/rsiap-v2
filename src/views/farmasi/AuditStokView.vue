<template>
  <div class="audit-stok-page">
    <!-- Page Header -->
    <div class="page-header d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <div>
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <h1 class="page-title mb-0">🔍 Audit &amp; Sirkulasi Perbekalan Farmasi</h1>
          <span
            v-if="attributesLoaded"
            class="badge"
            :class="batchModeDetected ? 'bg-purple text-white' : 'bg-secondary-subtle text-secondary border'"
            :title="batchModeDetected ? 'Gudang menyimpan stok per No. Batch & No. Faktur' : 'Mode standar Khanza (aktifkanbatch = no)'"
          >
            <i class="fas me-1" :class="batchModeDetected ? 'fa-layer-group' : 'fa-boxes'"></i>
            {{ batchModeDetected ? 'Mode Batch Aktif' : 'Mode Non-Batch' }}
          </span>
        </div>
        <p class="page-subtitle text-muted mb-0 mt-1">
          Lacak perjalanan stok dari SO / Penerimaan hingga pemakaian pasien &amp; deteksi otomatis selisih stok.
        </p>
      </div>
      <div class="d-flex gap-2 align-items-center">
        <button
          class="btn btn-outline-secondary btn-sm"
          @click="fetchAudit(1, true)"
          :disabled="loading"
          title="Hitung ulang langsung dari database (lewati cache 5 menit)"
        >
          <i class="fas fa-sync-alt me-1" :class="{ 'fa-spin': loading }"></i>
          Refresh Data
        </button>
        <button
          class="btn btn-success btn-sm"
          @click="handleExportCsv"
          :disabled="exporting || loading"
        >
          <span v-if="exporting" class="spinner-border spinner-border-sm me-1"></span>
          <i v-else class="fas fa-file-csv me-1"></i>
          Export CSV
        </button>
      </div>
    </div>

    <!-- Filter Card -->
    <div class="card shadow-sm border-0 mb-3 filter-card">
      <div class="card-body py-3">
        <div class="row g-2 align-items-end">
          <!-- Depo -->
          <div class="col-md-3">
            <label class="form-label small fw-bold text-muted mb-1">
              Depo / Lokasi
              <span v-if="selectedDepot?.last_opname_date" class="fw-normal text-primary ms-1">
                (SO terakhir: {{ selectedDepot.last_opname_date }})
              </span>
            </label>
            <v-select
              v-model="filters.kd_bangsal"
              :options="depotOptions"
              label="label"
              :reduce="opt => opt.kd_bangsal"
              :clearable="false"
              placeholder="Pilih Depo..."
              class="style-chooser-sm"
              @update:modelValue="onDepotChange"
            >
              <template #option="opt">
                <div class="d-flex justify-content-between align-items-center">
                  <span>{{ opt.nm_bangsal }} <small class="text-muted">({{ opt.kd_bangsal }})</small></span>
                  <span v-if="opt.minus_count > 0" class="badge bg-danger-subtle text-danger ms-2">
                    {{ opt.minus_count }} minus
                  </span>
                </div>
              </template>
            </v-select>
          </div>

          <!-- Tanggal Awal -->
          <div class="col-md-2 col-6">
            <label class="form-label small fw-bold text-muted mb-1">Tanggal Awal</label>
            <input v-model="filters.tgl_awal" type="date" class="form-control form-control-sm" @change="fetchAudit(1)" />
          </div>

          <!-- Tanggal Akhir -->
          <div class="col-md-2 col-6">
            <label class="form-label small fw-bold text-muted mb-1">Tanggal Akhir</label>
            <input v-model="filters.tgl_akhir" type="date" class="form-control form-control-sm" @change="fetchAudit(1)" />
          </div>

          <!-- Kategori -->
          <div class="col-md-2 col-6">
            <label class="form-label small fw-bold text-muted mb-1">Kategori</label>
            <select v-model="filters.kode_kategori" class="form-select form-select-sm" @change="fetchAudit(1)">
              <option value="">Semua Kategori</option>
              <option v-for="k in kategoriList" :key="k.kode" :value="k.kode">{{ k.nama }}</option>
            </select>
          </div>

          <!-- Pencarian -->
          <div class="col-md-3 col-6">
            <label class="form-label small fw-bold text-muted mb-1">Cari Barang / Batch</label>
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-light border-end-0">
                <i class="fas fa-search text-muted"></i>
              </span>
              <input
                v-model="filters.keyword"
                type="text"
                class="form-control border-start-0 ps-0"
                placeholder="Nama / Kode / No. Batch..."
                @keyup.enter="fetchAudit(1)"
                @input="debouncedSearch"
              />
              <button
                v-if="filters.keyword"
                class="btn btn-outline-secondary"
                type="button"
                @click="filters.keyword = ''; fetchAudit(1)"
              >
                <i class="fas fa-times"></i>
              </button>
            </div>
          </div>
        </div>

        <!-- Secondary filter bar: Quick Dates + Golongan + Display toggles -->
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2 pt-2 border-top">
          <div class="d-flex flex-wrap align-items-center gap-1">
            <span class="small text-muted me-1">Periode cepat:</span>
            <button
              v-if="selectedDepot?.last_opname_date"
              class="btn btn-outline-primary btn-xs"
              @click="applyDatePreset('last_so')"
            >
              <i class="fas fa-clipboard-check me-1"></i>Sejak SO Terakhir ({{ selectedDepot.last_opname_date }})
            </button>
            <button class="btn btn-outline-secondary btn-xs" @click="applyDatePreset('7d')">7 Hari</button>
            <button class="btn btn-outline-secondary btn-xs" @click="applyDatePreset('30d')">30 Hari</button>
            <button class="btn btn-outline-secondary btn-xs" @click="applyDatePreset('month')">Bulan Ini</button>
          </div>

          <div class="d-flex flex-wrap align-items-center gap-3">
            <div class="d-flex align-items-center gap-1">
              <label class="small text-muted mb-0">Golongan:</label>
              <select v-model="filters.kode_golongan" class="form-select form-select-sm py-0" style="width: 150px;" @change="fetchAudit(1)">
                <option value="">Semua</option>
                <option v-for="g in golonganList" :key="g.kode" :value="g.kode">{{ g.nama }}</option>
              </select>
            </div>

            <div class="form-check form-switch mb-0">
              <input id="toggleRupiah" v-model="showRupiah" class="form-check-input" type="checkbox" />
              <label class="form-check-label small" for="toggleRupiah">Tampilkan Rp HPP</label>
            </div>

            <div v-if="batchModeDetected" class="form-check form-switch mb-0">
              <input
                id="toggleBatch"
                v-model="groupByBatch"
                class="form-check-input"
                type="checkbox"
                @change="fetchAudit(1)"
              />
              <label class="form-check-label small fw-semibold text-purple" for="toggleBatch">
                Grup per Batch
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 4 Clickable KPI Cards -->
    <div class="row g-2 mb-3">
      <div class="col-6 col-lg-3">
        <div
          class="card kpi-card border-0 shadow-sm h-100"
          :class="{ 'kpi-active': filters.status_filter === 'all' }"
          @click="setStatusFilter('all')"
        >
          <div class="card-body py-2 px-3">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="kpi-label text-muted">Total Item Diaudit</div>
                <div class="kpi-value text-dark">{{ formatNum(kpi.total_items) }}</div>
              </div>
              <div class="kpi-icon bg-primary-subtle text-primary">
                <i class="fas fa-cubes"></i>
              </div>
            </div>
            <div class="small text-muted mt-1">
              <strong>{{ formatNum(kpi.moved_count) }}</strong> item ada pergerakan
            </div>
          </div>
        </div>
      </div>

      <div class="col-6 col-lg-3">
        <div
          class="card kpi-card border-0 shadow-sm h-100"
          :class="{ 'kpi-active-success': filters.status_filter === 'klop' }"
          @click="setStatusFilter('klop')"
        >
          <div class="card-body py-2 px-3">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="kpi-label text-muted">Stok Sesuai</div>
                <div class="kpi-value text-success">{{ formatNum(kpi.klop_count) }}</div>
              </div>
              <div class="kpi-icon bg-success-subtle text-success">
                <i class="fas fa-check-circle"></i>
              </div>
            </div>
            <div class="small text-muted mt-1">
              {{ kpi.total_items ? ((kpi.klop_count / kpi.total_items) * 100).toFixed(1) : '0.0' }}% sesuai teoritis
            </div>
          </div>
        </div>
      </div>

      <div class="col-6 col-lg-3">
        <div
          class="card kpi-card border-0 shadow-sm h-100"
          :class="{ 'kpi-active-danger': filters.status_filter === 'miss' }"
          @click="setStatusFilter('miss')"
        >
          <div class="card-body py-2 px-3">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="kpi-label text-muted">Item Selisih</div>
                <div class="kpi-value text-danger">{{ formatNum(kpi.miss_count) }}</div>
              </div>
              <div class="kpi-icon bg-danger-subtle text-danger">
                <i class="fas fa-exclamation-triangle"></i>
              </div>
            </div>
            <div class="small text-muted mt-1">
              <span class="text-danger fw-semibold">{{ formatNum(kpi.minus_count) }}</span> stok minus ·
              <span class="text-warning-emphasis fw-semibold">{{ formatNum(kpi.so_selisih_count) }}</span> koreksi SO
            </div>
          </div>
        </div>
      </div>

      <div class="col-6 col-lg-3">
        <div class="card kpi-card border-0 shadow-sm h-100" @click="setStatusFilter('miss')">
          <div class="card-body py-2 px-3">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="kpi-label text-muted">Total Nilai Selisih (HPP)</div>
                <div class="kpi-value" :class="kpi.total_nilai_selisih > 0 ? 'text-danger' : 'text-success'">
                  {{ formatRp(kpi.total_nilai_selisih) }}
                </div>
              </div>
              <div class="kpi-icon bg-warning-subtle text-warning-emphasis">
                <i class="fas fa-coins"></i>
              </div>
            </div>
            <div class="small text-muted mt-1 text-truncate" :title="formatRp(kpi.total_nilai_stok_aktual)">
              Nilai Stok Aktual: <strong>{{ formatRp(kpi.total_nilai_stok_aktual) }}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Table Card -->
    <div class="card shadow-sm border-0">
      <!-- Toolbar: Quick Filter Pills & Sort -->
      <div class="card-header bg-white py-2 px-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="d-flex flex-wrap gap-1">
          <button
            v-for="pill in statusPills"
            :key="pill.key"
            class="btn btn-sm rounded-pill px-3"
            :class="filters.status_filter === pill.key ? pill.activeClass : 'btn-outline-secondary'"
            @click="setStatusFilter(pill.key)"
          >
            {{ pill.label }}
            <span class="badge ms-1" :class="filters.status_filter === pill.key ? 'bg-white text-dark' : 'bg-light text-dark'">
              {{ formatNum(pill.count()) }}
            </span>
          </button>
        </div>

        <div class="d-flex align-items-center gap-2">
          <label class="small text-muted mb-0">Urutkan:</label>
          <select v-model="filters.sort_by" class="form-select form-select-sm" style="width: 185px;" @change="fetchAudit(1)">
            <option value="selisih_abs">Selisih Qty Terbesar</option>
            <option value="nilai_selisih">Nilai Selisih Rp Terbesar</option>
            <option value="total_keluar">Total Keluar Terbesar</option>
            <option value="total_masuk">Total Masuk Terbesar</option>
            <option value="stok_aktual">Stok Aktual Terbesar</option>
            <option value="nama_brng">Nama Barang (A-Z)</option>
          </select>
          <button
            class="btn btn-outline-secondary btn-sm"
            :title="filters.sort_dir === 'desc' ? 'Urutan Menurun (DESC)' : 'Urutan Menaik (ASC)'"
            @click="toggleSortDir"
          >
            <i class="fas" :class="filters.sort_dir === 'desc' ? 'fa-sort-amount-down' : 'fa-sort-amount-up'"></i>
          </button>
        </div>
      </div>

      <!-- Table -->
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 audit-table">
            <thead class="table-light text-secondary">
              <tr>
                <th style="width: 36px;"></th>
                <th>Barang</th>
                <th class="text-end">Stok Awal</th>
                <th class="text-end text-success">+ Masuk</th>
                <th class="text-end text-danger">- Keluar</th>
                <th class="text-end text-warning-emphasis">± Koreksi SO</th>
                <th class="text-end">Teoritis</th>
                <th class="text-end">Aktual</th>
                <th class="text-end">Selisih</th>
                <th class="text-center">Status</th>
                <th class="text-center" style="width: 96px;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="11" class="text-center py-5">
                  <div class="spinner-border text-primary spinner-border-sm me-2"></div>
                  <span class="text-muted">Menghitung sirkulasi &amp; mendeteksi selisih...</span>
                </td>
              </tr>
              <tr v-else-if="items.length === 0">
                <td colspan="11" class="text-center py-5 text-muted">
                  <i class="fas fa-check-double fa-2x mb-2 text-success opacity-50"></i>
                  <div>Tidak ada data yang sesuai dengan filter saat ini.</div>
                </td>
              </tr>
              <template v-else v-for="row in items" :key="rowKey(row)">
                <tr :class="{ 'table-danger-soft': row.status_audit === 'MISS' }">
                  <td class="text-center">
                    <button
                      class="btn btn-xs btn-link text-secondary p-0"
                      @click="toggleExpand(rowKey(row))"
                      title="Lihat rincian sumber masuk & keluar"
                    >
                      <i class="fas" :class="expandedKeys.has(rowKey(row)) ? 'fa-chevron-down' : 'fa-chevron-right'"></i>
                    </button>
                  </td>
                  <td>
                    <div class="fw-semibold text-dark">{{ row.nama_brng }}</div>
                    <div class="small text-muted d-flex flex-wrap align-items-center gap-1">
                      <span>{{ row.kode_brng }}</span>
                      <span>·</span>
                      <span>{{ row.satuan || '-' }}</span>
                      <span v-if="row.no_batch" class="badge bg-purple-subtle text-purple">
                        Batch: {{ row.no_batch }}
                      </span>
                      <span v-if="row.no_faktur" class="badge bg-light text-dark border">
                        Faktur: {{ row.no_faktur }}
                      </span>
                      <span v-else-if="row.batch_count > 1" class="badge bg-info-subtle text-info-emphasis">
                        {{ row.batch_count }} batch
                      </span>
                    </div>
                  </td>
                  <td class="text-end font-monospace">{{ formatQty(row.stok_awal) }}</td>
                  <td class="text-end font-monospace text-success">
                    <div>{{ row.total_masuk > 0 ? '+' + formatQty(row.total_masuk) : '0' }}</div>
                    <div v-if="showRupiah && row.nilai_masuk > 0" class="rp-sub">{{ formatRp(row.nilai_masuk) }}</div>
                  </td>
                  <td class="text-end font-monospace text-danger">
                    <div>{{ row.total_keluar > 0 ? '-' + formatQty(row.total_keluar) : '0' }}</div>
                    <div v-if="showRupiah && row.nilai_keluar > 0" class="rp-sub">{{ formatRp(row.nilai_keluar) }}</div>
                  </td>
                  <td class="text-end font-monospace">
                    <span
                      v-if="Math.abs(row.koreksi_so) > 0.0001"
                      class="badge"
                      :class="row.koreksi_so > 0 ? 'bg-info-subtle text-info-emphasis' : 'bg-warning-subtle text-warning-emphasis'"
                    >
                      {{ row.koreksi_so > 0 ? '+' : '' }}{{ formatQty(row.koreksi_so) }}
                    </span>
                    <span v-else class="text-muted">0</span>
                  </td>
                  <td class="text-end font-monospace fw-semibold">{{ formatQty(row.stok_teoritis) }}</td>
                  <td class="text-end font-monospace fw-bold" :class="{ 'text-danger': row.stok_aktual < 0 }">
                    <div>{{ formatQty(row.stok_aktual) }}</div>
                    <div v-if="showRupiah" class="rp-sub fw-normal">{{ formatRp(row.nilai_stok_aktual) }}</div>
                  </td>
                  <td class="text-end font-monospace fw-bold">
                    <span :class="Math.abs(row.selisih) > 0.0001 ? 'text-danger' : 'text-success'">
                      {{ row.selisih > 0 ? '+' : '' }}{{ formatQty(row.selisih) }}
                    </span>
                    <div v-if="showRupiah && Math.abs(row.nilai_selisih) > 0.01" class="rp-sub text-danger fw-normal">
                      {{ formatRp(row.nilai_selisih) }}
                    </div>
                  </td>
                  <td class="text-center">
                    <span
                      class="badge"
                      :class="row.status_audit === 'MISS' ? 'bg-danger' : 'bg-success-subtle text-success border border-success-subtle'"
                    >
                      <i class="fas me-1" :class="row.status_audit === 'MISS' ? 'fa-exclamation-circle' : 'fa-check'"></i>
                      {{ row.status_audit === 'MISS' ? 'Selisih' : 'Sesuai' }}
                    </span>
                  </td>
                  <td class="text-center">
                    <button
                      class="btn btn-sm"
                      :class="row.status_audit === 'MISS' ? 'btn-danger' : 'btn-outline-primary'"
                      @click="openTraceModal(row)"
                    >
                      <i class="fas fa-search-location me-1"></i>Lacak
                    </button>
                  </td>
                </tr>

                <!-- Inline Expanded Breakdown Row -->
                <tr v-if="expandedKeys.has(rowKey(row))" class="bg-light">
                  <td></td>
                  <td colspan="10" class="py-2 px-3">
                    <div class="row g-3 small">
                      <div class="col-md-6">
                        <div class="fw-bold text-success mb-1">
                          <i class="fas fa-arrow-down me-1"></i>Rincian Stok Masuk ({{ formatQty(row.total_masuk) }})
                        </div>
                        <div class="d-flex flex-wrap gap-2">
                          <span class="breakdown-chip">Penerimaan: <strong>{{ formatQty(row.masuk_detail?.penerimaan) }}</strong></span>
                          <span class="breakdown-chip">Pengadaan: <strong>{{ formatQty(row.masuk_detail?.pengadaan) }}</strong></span>
                          <span class="breakdown-chip">Hibah: <strong>{{ formatQty(row.masuk_detail?.hibah) }}</strong></span>
                          <span class="breakdown-chip">Mutasi Masuk: <strong>{{ formatQty(row.masuk_detail?.mutasi_masuk) }}</strong></span>
                          <span class="breakdown-chip">Retur Jual: <strong>{{ formatQty(row.masuk_detail?.retur_jual) }}</strong></span>
                          <span class="breakdown-chip">Retur Piutang: <strong>{{ formatQty(row.masuk_detail?.retur_piutang) }}</strong></span>
                        </div>
                      </div>
                      <div class="col-md-6">
                        <div class="fw-bold text-danger mb-1">
                          <i class="fas fa-arrow-up me-1"></i>Rincian Stok Keluar ({{ formatQty(row.total_keluar) }})
                        </div>
                        <div class="d-flex flex-wrap gap-2">
                          <span class="breakdown-chip">Pasien (Pemberian): <strong>{{ formatQty(row.keluar_detail?.pemberian_obat) }}</strong></span>
                          <span class="breakdown-chip">Resep Pulang: <strong>{{ formatQty(row.keluar_detail?.resep_pulang) }}</strong></span>
                          <span class="breakdown-chip">Penjualan: <strong>{{ formatQty(row.keluar_detail?.penjualan) }}</strong></span>
                          <span class="breakdown-chip">Piutang: <strong>{{ formatQty(row.keluar_detail?.piutang) }}</strong></span>
                          <span class="breakdown-chip">Stok Keluar: <strong>{{ formatQty(row.keluar_detail?.stok_keluar) }}</strong></span>
                          <span class="breakdown-chip">Mutasi Keluar: <strong>{{ formatQty(row.keluar_detail?.mutasi_keluar) }}</strong></span>
                          <span class="breakdown-chip">Retur Beli: <strong>{{ formatQty(row.keluar_detail?.retur_beli) }}</strong></span>
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination Footer -->
      <div class="card-footer bg-white py-2 px-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="small text-muted">
          Menampilkan <strong>{{ items.length }}</strong> dari <strong>{{ formatNum(pagination.total) }}</strong> item
          <span v-if="meta.cached_at" class="ms-2 text-secondary">
            · <i class="far fa-clock me-1"></i>Data per {{ meta.cached_at }}
          </span>
        </div>

        <div class="d-flex align-items-center gap-2">
          <select v-model.number="pagination.per_page" class="form-select form-select-sm" style="width: 80px;" @change="fetchAudit(1)">
            <option :value="25">25</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
          <nav v-if="pagination.last_page > 1">
            <ul class="pagination pagination-sm mb-0">
              <li class="page-item" :class="{ disabled: pagination.current_page <= 1 }">
                <button class="page-link" @click="fetchAudit(pagination.current_page - 1)">&laquo;</button>
              </li>
              <li
                v-for="p in visiblePages"
                :key="p"
                class="page-item"
                :class="{ active: p === pagination.current_page }"
              >
                <button class="page-link" @click="fetchAudit(p)">{{ p }}</button>
              </li>
              <li class="page-item" :class="{ disabled: pagination.current_page >= pagination.last_page }">
                <button class="page-link" @click="fetchAudit(pagination.current_page + 1)">&raquo;</button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </div>

    <!-- Level 2: Trace Modal / Slide-over -->
    <div v-if="traceModal.open" class="trace-backdrop" @click.self="closeTraceModal">
      <div class="trace-drawer shadow-lg">
        <!-- Drawer Header -->
        <div class="trace-header d-flex justify-content-between align-items-start gap-2 p-3 border-bottom bg-light">
          <div>
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <h5 class="mb-0 fw-bold">
                <i class="fas fa-route text-primary me-2"></i>
                {{ traceModal.data?.barang?.nama_brng || traceModal.selectedRow?.nama_brng }}
              </h5>
              <span class="badge bg-secondary-subtle text-secondary border">
                {{ traceModal.selectedRow?.kode_brng }}
              </span>
              <span
                v-if="traceModal.data?.summary"
                class="badge"
                :class="traceModal.data.summary.status_audit === 'MISS' ? 'bg-danger' : 'bg-success'"
              >
                {{ traceModal.data.summary.status_audit === 'MISS' ? 'Selisih' : 'Sesuai' }}
              </span>
            </div>
            <div class="small text-muted mt-1">
              <i class="fas fa-warehouse me-1"></i>{{ traceModal.data?.nm_bangsal || filters.kd_bangsal }}
              <span class="mx-2">|</span>
              <i class="far fa-calendar-alt me-1"></i>{{ filters.tgl_awal }} s/d {{ filters.tgl_akhir }}
              <span v-if="traceModal.data?.barang?.harga_beli" class="mx-2">|</span>
              <span v-if="traceModal.data?.barang?.harga_beli">HPP: {{ formatRp(traceModal.data.barang.harga_beli) }}</span>
            </div>
          </div>

          <div class="d-flex align-items-center gap-2">
            <!-- Batch Selector if multiple batches exist -->
            <select
              v-if="traceModal.data?.batches?.length > 1"
              v-model="traceModal.selectedBatchKey"
              class="form-select form-select-sm"
              style="max-width: 240px;"
              @change="onTraceBatchChange"
            >
              <option value="">Semua Batch ({{ traceModal.data.batches.length }})</option>
              <option
                v-for="b in traceModal.data.batches"
                :key="`${b.no_batch}|${b.no_faktur}`"
                :value="`${b.no_batch}|${b.no_faktur}`"
              >
                Batch: {{ b.no_batch || '(kosong)' }} | Faktur: {{ b.no_faktur || '-' }} (Stok: {{ formatQty(b.stok) }})
              </option>
            </select>
            <button class="btn-close" @click="closeTraceModal"></button>
          </div>
        </div>

        <!-- Drawer Body -->
        <div class="trace-body p-3">
          <div v-if="traceModal.loading" class="text-center py-5">
            <div class="spinner-border text-primary"></div>
            <div class="mt-2 text-muted">Melacak riwayat pergerakan stok &amp; mengecek rantai transaksi...</div>
          </div>

          <template v-else-if="traceModal.data">
            <!-- Visual Flow Summary Bar -->
            <div v-if="traceModal.data.summary" class="flow-bar mb-3">
              <div class="flow-step">
                <div class="flow-label">Stok Awal</div>
                <div class="flow-val">{{ formatQty(traceModal.data.summary.stok_awal) }}</div>
              </div>
              <div class="flow-op">+</div>
              <div class="flow-step text-success">
                <div class="flow-label">Masuk</div>
                <div class="flow-val">+{{ formatQty(traceModal.data.summary.total_masuk) }}</div>
              </div>
              <div class="flow-op">-</div>
              <div class="flow-step text-danger">
                <div class="flow-label">Keluar</div>
                <div class="flow-val">-{{ formatQty(traceModal.data.summary.total_keluar) }}</div>
              </div>
              <div class="flow-op">±</div>
              <div class="flow-step text-warning-emphasis">
                <div class="flow-label">Koreksi SO</div>
                <div class="flow-val">{{ traceModal.data.summary.koreksi_so > 0 ? '+' : '' }}{{ formatQty(traceModal.data.summary.koreksi_so) }}</div>
              </div>
              <div class="flow-op">=</div>
              <div class="flow-step bg-light">
                <div class="flow-label">Teoritis</div>
                <div class="flow-val">{{ formatQty(traceModal.data.summary.stok_teoritis) }}</div>
              </div>
              <div class="flow-op">vs</div>
              <div class="flow-step bg-light">
                <div class="flow-label">Aktual</div>
                <div class="flow-val" :class="{ 'text-danger': traceModal.data.summary.stok_aktual < 0 }">
                  {{ formatQty(traceModal.data.summary.stok_aktual) }}
                </div>
              </div>
              <div class="flow-step" :class="traceModal.data.summary.status_audit === 'MISS' ? 'flow-miss' : 'flow-klop'">
                <div class="flow-label">Selisih</div>
                <div class="flow-val">
                  {{ traceModal.data.summary.selisih > 0 ? '+' : '' }}{{ formatQty(traceModal.data.summary.selisih) }}
                </div>
                <div class="small" style="font-size: 0.72rem;">
                  {{ formatRp(traceModal.data.summary.nilai_selisih) }}
                </div>
              </div>
            </div>

            <!-- Anomaly / Diagnosis Banner -->
            <div
              v-if="hasAnyAnomaly || traceModal.data.summary?.status_audit === 'MISS'"
              class="alert py-2 px-3 mb-3"
              :class="traceModal.data.summary?.status_audit === 'MISS' ? 'alert-danger' : 'alert-warning'"
            >
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div class="small">
                  <i class="fas fa-exclamation-triangle me-2"></i>
                  <strong>{{ traceModal.data.summary?.status_audit === 'MISS' ? 'Analisa Penyebab Selisih:' : 'Catatan Anomali pada Riwayat:' }}</strong>
                  <span v-if="traceModal.data.anomalies.backdate_tx > 0" class="badge bg-warning text-dark border border-danger ms-2">
                    {{ traceModal.data.anomalies.backdate_tx }} Input Backdate (Luar Periode)
                  </span>
                  <span v-if="traceModal.data.anomalies.chain_breaks > 0" class="badge bg-danger ms-1">
                    {{ traceModal.data.anomalies.chain_breaks }} Putus Rantai
                  </span>
                  <span v-if="traceModal.data.anomalies.math_errors > 0" class="badge bg-dark ms-1">
                    {{ traceModal.data.anomalies.math_errors }} Hitung Salah
                  </span>
                  <span v-if="traceModal.data.anomalies.duplicate_opname > 0" class="badge bg-warning text-dark border border-danger ms-1">
                    {{ traceModal.data.anomalies.duplicate_opname }} SO Ganda (Timpa)
                  </span>
                  <span v-if="traceModal.data.anomalies.negative_points > 0" class="badge bg-warning text-dark ms-1">
                    {{ traceModal.data.anomalies.negative_points }} Stok Minus
                  </span>
                  <span v-if="traceModal.data.anomalies.deleted_tx > 0" class="badge bg-secondary ms-1">
                    {{ traceModal.data.anomalies.deleted_tx }} Transaksi Hapus
                  </span>
                  <span v-if="traceModal.data.anomalies.stray_non_batch > 0" class="badge bg-purple text-white ms-1">
                    {{ traceModal.data.anomalies.stray_non_batch }} Non-Batch Nyasar
                  </span>
                </div>
                <button
                  v-if="traceModal.data.anomalies.first_anomaly_index !== null"
                  class="btn btn-danger btn-sm"
                  @click="jumpToFirstAnomaly"
                >
                  <i class="fas fa-crosshairs me-1"></i>Lompat ke Anomali Pertama
                </button>
              </div>
              <ul v-if="traceModal.data.diagnosis?.length" class="small mb-0 mt-2 ps-3">
                <li v-for="(msg, idx) in traceModal.data.diagnosis" :key="idx">{{ msg }}</li>
              </ul>
            </div>

            <div v-else class="alert alert-success py-2 px-3 mb-3 small">
              <i class="fas fa-check-circle me-2"></i>
              Stok <strong>Sesuai</strong> dan rantai kartu stok (<code>riwayat_barang_medis</code>) utuh pada periode ini.
            </div>

            <!-- Sub-tabs -->
            <ul class="nav nav-tabs nav-tabs-sm mb-2 flex-nowrap overflow-auto">
              <li class="nav-item" v-for="t in traceTabs" :key="t.key">
                <a
                  href="#"
                  class="nav-link text-nowrap py-1 px-2 small"
                  :class="{ active: traceModal.activeTab === t.key }"
                  @click.prevent="traceModal.activeTab = t.key"
                >
                  {{ t.label }}
                  <span class="badge rounded-pill ms-1" :class="t.count > 0 ? 'bg-primary-subtle text-primary' : 'bg-light text-muted'">
                    {{ t.count }}
                  </span>
                </a>
              </li>
            </ul>

            <!-- Tab: Timeline Riwayat -->
            <div v-if="traceModal.activeTab === 'timeline'">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <div class="form-check form-switch mb-0">
                  <input id="onlyAnomaly" v-model="traceModal.onlyAnomalies" class="form-check-input" type="checkbox" />
                  <label class="form-check-label small" for="onlyAnomaly">Tampilkan hanya baris anomali / hapus</label>
                </div>
                <span v-if="traceModal.data.timeline_truncated" class="small text-warning-emphasis">
                  <i class="fas fa-info-circle me-1"></i>Menampilkan maks 2.000 baris pertama. Persempit rentang tanggal jika perlu.
                </span>
              </div>

              <div class="table-responsive trace-table-wrap">
                <table class="table table-bordered table-sm table-hover mb-0 small">
                  <thead class="table-light sticky-top">
                    <tr>
                      <th title="Tanggal & jam saat tombol Simpan/Hapus diklik di Khanza">Waktu Input</th>
                      <th>Posisi &amp; Status</th>
                      <th class="text-end">Awal</th>
                      <th class="text-end text-success">Masuk</th>
                      <th class="text-end text-danger">Keluar</th>
                      <th class="text-end fw-bold">Akhir</th>
                      <th>Batch / Faktur</th>
                      <th>Petugas</th>
                      <th>Keterangan &amp; Flag</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="filteredTimeline.length === 0">
                      <td colspan="9" class="text-center py-4 text-muted">Tidak ada baris riwayat pada filter ini.</td>
                    </tr>
                    <tr
                      v-for="row in filteredTimeline"
                      :key="row.index"
                      :id="'trace-row-' + row.index"
                      :class="timelineRowClass(row)"
                    >
                      <td class="text-nowrap">
                        <div>{{ row.tanggal }}</div>
                        <small class="text-muted">{{ row.jam }}</small>
                      </td>
                      <td class="text-nowrap">
                        <div class="fw-semibold">{{ row.posisi }}</div>
                        <span
                          class="badge"
                          :class="row.status === 'Hapus' ? 'bg-secondary' : 'bg-light text-dark border'"
                        >
                          {{ row.status }}
                        </span>
                      </td>
                      <td class="text-end font-monospace">{{ formatQty(row.stok_awal) }}</td>
                      <td class="text-end font-monospace text-success">{{ row.masuk > 0 ? '+' + formatQty(row.masuk) : '0' }}</td>
                      <td class="text-end font-monospace text-danger">{{ row.keluar > 0 ? '-' + formatQty(row.keluar) : '0' }}</td>
                      <td class="text-end font-monospace fw-bold" :class="{ 'text-danger': row.stok_akhir < 0 }">
                        {{ formatQty(row.stok_akhir) }}
                      </td>
                      <td class="text-nowrap">
                        <div v-if="row.no_batch || row.no_faktur">
                          <span v-if="row.no_batch" class="badge bg-purple-subtle text-purple me-1">{{ row.no_batch }}</span>
                          <small class="text-muted">{{ row.no_faktur }}</small>
                        </div>
                        <span v-else class="text-muted">-</span>
                      </td>
                      <td class="text-nowrap">
                        <div v-if="row.petugas_nama" class="fw-semibold">{{ row.petugas_nama }}</div>
                        <small :class="row.petugas_nama ? 'text-muted' : ''">{{ row.petugas || '-' }}</small>
                      </td>
                      <td>
                        <div class="d-flex flex-wrap gap-1 mb-1" v-if="rowHasFlag(row) || row.posisi === 'Opname' || row.is_backdate">
                          <span v-if="row.is_chain_break" class="badge bg-danger">
                            PUTUS RANTAI ({{ row.chain_gap > 0 ? '+' : '' }}{{ formatQty(row.chain_gap) }})
                          </span>
                          <span v-if="row.is_math_error" class="badge bg-dark">HITUNG SALAH</span>
                          <span
                            v-if="row.is_outside_period"
                            class="badge bg-danger"
                            title="Diinput pada tanggal ini di Khanza, tetapi Tgl.Datang (tgl_pesan) di faktur berada di luar periode filter"
                          >
                            BACKDATE · Tgl.Datang: {{ row.source_date }} (Luar Periode)
                          </span>
                          <span
                            v-else-if="row.is_backdate"
                            class="badge bg-warning-subtle text-warning-emphasis border border-warning"
                            title="Tanggal input ke Khanza berbeda dengan Tgl.Datang di faktur"
                          >
                            Tgl.Datang: {{ row.source_date }}
                          </span>
                          <span
                            v-if="row.is_duplicate_opname"
                            class="badge bg-warning text-dark border border-danger"
                            title="Lebih dari 1x Stock Opname di hari yang sama — data SO sebelumnya tertimpa di tabel opname"
                          >
                            SO GANDA ({{ row.opname_delta > 0 ? '+' : '' }}{{ formatQty(row.opname_delta) }})
                          </span>
                          <span
                            v-else-if="row.posisi === 'Opname' && row.opname_delta !== null"
                            class="badge bg-info-subtle text-info-emphasis border border-info-subtle"
                          >
                            KOREKSI SO ({{ row.opname_delta > 0 ? '+' : '' }}{{ formatQty(row.opname_delta) }})
                          </span>
                          <span v-if="row.is_negative" class="badge bg-warning text-dark">STOK MINUS</span>
                          <span v-if="row.is_deleted_tx" class="badge bg-secondary">HAPUS</span>
                          <span v-if="row.is_stray_non_batch" class="badge bg-purple text-white">NON-BATCH NYASAR</span>
                        </div>
                        <div class="text-muted" style="max-width: 280px; word-break: break-word;">
                          {{ row.keterangan || '-' }}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Tab: Penerimaan -->
            <div v-else-if="traceModal.activeTab === 'penerimaan'" class="table-responsive trace-table-wrap">
              <table class="table table-bordered table-sm small mb-0">
                <thead class="table-light sticky-top">
                  <tr>
                    <th>Tgl Pesan</th>
                    <th>No. Faktur</th>
                    <th>Suplier</th>
                    <th class="text-end">Qty</th>
                    <th class="text-end">Total</th>
                    <th>Batch / ED</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!traceModal.data.sources?.penerimaan?.length">
                    <td colspan="6" class="text-center py-4 text-muted">Tidak ada penerimaan pada periode ini.</td>
                  </tr>
                  <tr v-for="(r, i) in traceModal.data.sources?.penerimaan" :key="i">
                    <td class="text-nowrap">{{ r.tanggal }}</td>
                    <td>{{ r.no_faktur }}</td>
                    <td>{{ r.suplier || '-' }}</td>
                    <td class="text-end font-monospace text-success">+{{ formatQty(r.qty) }}</td>
                    <td class="text-end font-monospace">{{ formatRp(r.total) }}</td>
                    <td class="text-nowrap">{{ r.no_batch || '-' }} / {{ r.kadaluarsa || '-' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Tab: Mutasi -->
            <div v-else-if="traceModal.activeTab === 'mutasi'" class="table-responsive trace-table-wrap">
              <table class="table table-bordered table-sm small mb-0">
                <thead class="table-light sticky-top">
                  <tr>
                    <th>Tanggal</th>
                    <th>Arah</th>
                    <th>Dari Depo</th>
                    <th>Ke Depo</th>
                    <th class="text-end">Qty</th>
                    <th>Batch / Faktur</th>
                    <th>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!traceModal.data.sources?.mutasi?.length">
                    <td colspan="7" class="text-center py-4 text-muted">Tidak ada mutasi pada periode ini.</td>
                  </tr>
                  <tr v-for="(r, i) in traceModal.data.sources?.mutasi" :key="i">
                    <td class="text-nowrap">{{ r.tanggal }}</td>
                    <td>
                      <span class="badge" :class="r.arah === 'MASUK' ? 'bg-success' : r.arah === 'KELUAR' ? 'bg-danger' : 'bg-info'">
                        {{ r.arah }}
                      </span>
                    </td>
                    <td>{{ r.dari_nama || r.kd_bangsaldari }}</td>
                    <td>{{ r.ke_nama || r.kd_bangsalke }}</td>
                    <td class="text-end font-monospace fw-semibold">{{ formatQty(r.qty) }}</td>
                    <td class="text-nowrap">{{ r.no_batch || '-' }} {{ r.no_faktur ? '/ ' + r.no_faktur : '' }}</td>
                    <td>{{ r.keterangan || '-' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Tab: Pemberian Obat Pasien -->
            <div v-else-if="traceModal.activeTab === 'pemberian_obat'" class="table-responsive trace-table-wrap">
              <table class="table table-bordered table-sm small mb-0">
                <thead class="table-light sticky-top">
                  <tr>
                    <th>Tanggal &amp; Jam</th>
                    <th>No. Rawat</th>
                    <th>Pasien</th>
                    <th>Status</th>
                    <th class="text-end">Qty</th>
                    <th class="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!traceModal.data.sources?.pemberian_obat?.length">
                    <td colspan="6" class="text-center py-4 text-muted">Tidak ada pemberian obat pasien pada periode ini.</td>
                  </tr>
                  <tr v-for="(r, i) in traceModal.data.sources?.pemberian_obat" :key="i">
                    <td class="text-nowrap">{{ r.tanggal }} {{ r.jam }}</td>
                    <td class="text-nowrap">{{ r.no_rawat }}</td>
                    <td>{{ r.nm_pasien || '-' }} <small class="text-muted">({{ r.no_rkm_medis || '-' }})</small></td>
                    <td><span class="badge bg-light text-dark border">{{ r.status }}</span></td>
                    <td class="text-end font-monospace text-danger">-{{ formatQty(r.qty) }}</td>
                    <td class="text-end font-monospace">{{ formatRp(r.total) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Tab: Resep Pulang -->
            <div v-else-if="traceModal.activeTab === 'resep_pulang'" class="table-responsive trace-table-wrap">
              <table class="table table-bordered table-sm small mb-0">
                <thead class="table-light sticky-top">
                  <tr>
                    <th>Tanggal &amp; Jam</th>
                    <th>No. Rawat</th>
                    <th>Pasien</th>
                    <th class="text-end">Qty</th>
                    <th class="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!traceModal.data.sources?.resep_pulang?.length">
                    <td colspan="5" class="text-center py-4 text-muted">Tidak ada resep pulang pada periode ini.</td>
                  </tr>
                  <tr v-for="(r, i) in traceModal.data.sources?.resep_pulang" :key="i">
                    <td class="text-nowrap">{{ r.tanggal }} {{ r.jam }}</td>
                    <td class="text-nowrap">{{ r.no_rawat }}</td>
                    <td>{{ r.nm_pasien || '-' }} <small class="text-muted">({{ r.no_rkm_medis || '-' }})</small></td>
                    <td class="text-end font-monospace text-danger">-{{ formatQty(r.qty) }}</td>
                    <td class="text-end font-monospace">{{ formatRp(r.total) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Tab: Penjualan -->
            <div v-else-if="traceModal.activeTab === 'penjualan'" class="table-responsive trace-table-wrap">
              <table class="table table-bordered table-sm small mb-0">
                <thead class="table-light sticky-top">
                  <tr>
                    <th>Tgl Jual</th>
                    <th>Nota</th>
                    <th>Pembeli</th>
                    <th>Status</th>
                    <th class="text-end">Qty</th>
                    <th class="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!traceModal.data.sources?.penjualan?.length">
                    <td colspan="6" class="text-center py-4 text-muted">Tidak ada penjualan bebas pada periode ini.</td>
                  </tr>
                  <tr v-for="(r, i) in traceModal.data.sources?.penjualan" :key="i">
                    <td class="text-nowrap">{{ r.tanggal }}</td>
                    <td>{{ r.nota_jual }}</td>
                    <td>{{ r.pembeli || '-' }}</td>
                    <td><span class="badge bg-light text-dark border">{{ r.status }}</span></td>
                    <td class="text-end font-monospace text-danger">-{{ formatQty(r.qty) }}</td>
                    <td class="text-end font-monospace">{{ formatRp(r.total) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Tab: Retur Jual -->
            <div v-else-if="traceModal.activeTab === 'retur_jual'" class="table-responsive trace-table-wrap">
              <table class="table table-bordered table-sm small mb-0">
                <thead class="table-light sticky-top">
                  <tr>
                    <th>Tgl Retur</th>
                    <th>No. Retur</th>
                    <th>No. Nota / Pasien</th>
                    <th class="text-end">Qty Retur</th>
                    <th class="text-end">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!traceModal.data.sources?.retur_jual?.length">
                    <td colspan="5" class="text-center py-4 text-muted">Tidak ada retur jual pada periode ini.</td>
                  </tr>
                  <tr v-for="(r, i) in traceModal.data.sources?.retur_jual" :key="i">
                    <td class="text-nowrap">{{ r.tanggal }}</td>
                    <td>{{ r.no_retur_jual }}</td>
                    <td>{{ r.nota_jual || '-' }} {{ r.nm_pasien ? '· ' + r.nm_pasien : '' }}</td>
                    <td class="text-end font-monospace text-success">+{{ formatQty(r.qty) }}</td>
                    <td class="text-end font-monospace">{{ formatRp(r.subtotal) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Tab: Stok Keluar -->
            <div v-else-if="traceModal.activeTab === 'stok_keluar'" class="table-responsive trace-table-wrap">
              <table class="table table-bordered table-sm small mb-0">
                <thead class="table-light sticky-top">
                  <tr>
                    <th>Tanggal</th>
                    <th>No. Keluar</th>
                    <th class="text-end">Qty</th>
                    <th class="text-end">Total</th>
                    <th>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!traceModal.data.sources?.stok_keluar?.length">
                    <td colspan="5" class="text-center py-4 text-muted">Tidak ada pengeluaran stok manual pada periode ini.</td>
                  </tr>
                  <tr v-for="(r, i) in traceModal.data.sources?.stok_keluar" :key="i">
                    <td class="text-nowrap">{{ r.tanggal }}</td>
                    <td>{{ r.no_keluar }}</td>
                    <td class="text-end font-monospace text-danger">-{{ formatQty(r.qty) }}</td>
                    <td class="text-end font-monospace">{{ formatRp(r.total) }}</td>
                    <td>{{ r.keterangan || '-' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Tab: History SO -->
            <div v-else-if="traceModal.activeTab === 'opname'" class="table-responsive trace-table-wrap">
              <table class="table table-bordered table-sm small mb-0">
                <thead class="table-light sticky-top">
                  <tr>
                    <th>Tanggal SO</th>
                    <th class="text-end">Stok Sistem</th>
                    <th class="text-end">Stok Real</th>
                    <th class="text-end text-danger">Hilang</th>
                    <th class="text-end text-success">Lebih</th>
                    <th>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!traceModal.data.sources?.opname?.length">
                    <td colspan="6" class="text-center py-4 text-muted">Tidak ada catatan Stock Opname pada periode ini.</td>
                  </tr>
                  <tr v-for="(r, i) in traceModal.data.sources?.opname" :key="i">
                    <td class="text-nowrap">{{ r.tanggal }}</td>
                    <td class="text-end font-monospace">{{ formatQty(r.stok) }}</td>
                    <td class="text-end font-monospace fw-bold">{{ formatQty(r.real) }}</td>
                    <td class="text-end font-monospace text-danger">{{ r.selisih > 0 ? '-' + formatQty(r.selisih) : '0' }}</td>
                    <td class="text-end font-monospace text-success">{{ r.lebih > 0 ? '+' + formatQty(r.lebih) : '0' }}</td>
                    <td>{{ r.keterangan || '-' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import Swal from 'sweetalert2'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import auditStokService from '@/services/auditStokService'

// Helper dates
const todayStr = () => new Date().toISOString().slice(0, 10)
const daysAgoStr = (days) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}
const startOfMonthStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

// State: Attributes
const attributesLoaded = ref(false)
const batchModeDetected = ref(false)
const depots = ref([])
const kategoriList = ref([])
const golonganList = ref([])

// State: Filters & Display
const filters = ref({
  kd_bangsal: '',
  tgl_awal: daysAgoStr(30),
  tgl_akhir: todayStr(),
  kode_kategori: '',
  kode_golongan: '',
  keyword: '',
  status_filter: 'all',
  sort_by: 'selisih_abs',
  sort_dir: 'desc'
})
const showRupiah = ref(false)
const groupByBatch = ref(false)

// State: Table & KPI
const loading = ref(false)
const exporting = ref(false)
const items = ref([])
const expandedKeys = ref(new Set())
const meta = ref({})
const kpi = ref({
  total_items: 0,
  klop_count: 0,
  miss_count: 0,
  so_selisih_count: 0,
  minus_count: 0,
  moved_count: 0,
  total_nilai_selisih: 0,
  total_nilai_stok_aktual: 0
})
const pagination = ref({
  current_page: 1,
  last_page: 1,
  per_page: 25,
  total: 0
})

// State: Level 2 Trace Modal
const traceModal = ref({
  open: false,
  loading: false,
  selectedRow: null,
  selectedBatchKey: '',
  activeTab: 'timeline',
  onlyAnomalies: false,
  highlightIdx: null,
  data: null
})

// Computed
const depotOptions = computed(() => [
  ...depots.value.map(d => ({
    ...d,
    label: `${d.nm_bangsal} (${d.kd_bangsal})`
  })),
  { kd_bangsal: 'ALL', nm_bangsal: 'Semua Depo (Konsolidasi)', label: 'Semua Depo (Konsolidasi)', minus_count: 0, last_opname_date: null }
])

const selectedDepot = computed(() =>
  depots.value.find(d => d.kd_bangsal === filters.value.kd_bangsal) || null
)

const statusPills = computed(() => [
  { key: 'all', label: 'Semua', activeClass: 'btn-primary', count: () => kpi.value.total_items },
  { key: 'miss', label: 'Ada Selisih', activeClass: 'btn-danger', count: () => kpi.value.miss_count },
  { key: 'minus', label: 'Stok Minus', activeClass: 'btn-warning text-dark', count: () => kpi.value.minus_count },
  { key: 'so_selisih', label: 'Ada Koreksi SO', activeClass: 'btn-info text-dark', count: () => kpi.value.so_selisih_count },
  { key: 'moved', label: 'Ada Pergerakan', activeClass: 'btn-secondary', count: () => kpi.value.moved_count },
  { key: 'klop', label: 'Sesuai', activeClass: 'btn-success', count: () => kpi.value.klop_count }
])

const visiblePages = computed(() => {
  const cur = pagination.value.current_page
  const last = pagination.value.last_page
  const pages = []
  const start = Math.max(1, cur - 2)
  const end = Math.min(last, cur + 2)
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
})

const hasAnyAnomaly = computed(() => {
  const a = traceModal.value.data?.anomalies
  if (!a) return false
  return (a.chain_breaks || 0) + (a.math_errors || 0) + (a.duplicate_opname || 0) + (a.backdate_tx || 0) + (a.negative_points || 0) + (a.deleted_tx || 0) + (a.stray_non_batch || 0) > 0
})

const traceTabs = computed(() => {
  const d = traceModal.value.data
  if (!d) return []
  const s = d.sources || {}
  return [
    { key: 'timeline', label: 'Timeline Riwayat', count: d.timeline?.length || 0 },
    { key: 'penerimaan', label: 'Penerimaan', count: s.penerimaan?.length || 0 },
    { key: 'mutasi', label: 'Mutasi', count: s.mutasi?.length || 0 },
    { key: 'pemberian_obat', label: 'Pasien', count: s.pemberian_obat?.length || 0 },
    { key: 'resep_pulang', label: 'Resep Pulang', count: s.resep_pulang?.length || 0 },
    { key: 'penjualan', label: 'Penjualan', count: s.penjualan?.length || 0 },
    { key: 'retur_jual', label: 'Retur Jual', count: s.retur_jual?.length || 0 },
    { key: 'stok_keluar', label: 'Stok Keluar', count: s.stok_keluar?.length || 0 },
    { key: 'opname', label: 'History SO', count: s.opname?.length || 0 }
  ]
})

const filteredTimeline = computed(() => {
  const rows = traceModal.value.data?.timeline || []
  if (!traceModal.value.onlyAnomalies) return rows
  return rows.filter(rowHasFlag)
})

// Formatters
const formatNum = (val) => Number(val || 0).toLocaleString('id-ID')
const formatQty = (val) => {
  const n = Number(val || 0)
  return Number.isInteger(n) ? n.toLocaleString('id-ID') : n.toLocaleString('id-ID', { maximumFractionDigits: 2 })
}
const formatRp = (val) => {
  const n = Number(val || 0)
  return 'Rp ' + Math.round(n).toLocaleString('id-ID')
}

const rowKey = (row) => `${row.kode_brng}|${row.no_batch || ''}|${row.no_faktur || ''}`
const rowHasFlag = (row) =>
  row.is_chain_break || row.is_math_error || row.is_duplicate_opname || row.is_outside_period || row.is_negative || row.is_deleted_tx || row.is_stray_non_batch

const timelineRowClass = (row) => {
  const cls = []
  if (traceModal.value.highlightIdx === row.index) cls.push('row-jump-highlight')
  if (row.is_chain_break || row.is_math_error) cls.push('table-danger')
  else if (row.is_duplicate_opname || row.is_outside_period || row.is_negative) cls.push('table-warning')
  else if (row.is_deleted_tx) cls.push('table-secondary')
  return cls.join(' ')
}

// Actions
let searchTimer = null
const debouncedSearch = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => fetchAudit(1), 350)
}

const toggleExpand = (key) => {
  const next = new Set(expandedKeys.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedKeys.value = next
}

const setStatusFilter = (status) => {
  filters.value.status_filter = status
  fetchAudit(1)
}

const toggleSortDir = () => {
  filters.value.sort_dir = filters.value.sort_dir === 'desc' ? 'asc' : 'desc'
  fetchAudit(1)
}

const applyDatePreset = (preset) => {
  filters.value.tgl_akhir = todayStr()
  if (preset === 'last_so' && selectedDepot.value?.last_opname_date) {
    filters.value.tgl_awal = selectedDepot.value.last_opname_date
  } else if (preset === '7d') {
    filters.value.tgl_awal = daysAgoStr(7)
  } else if (preset === '30d') {
    filters.value.tgl_awal = daysAgoStr(30)
  } else if (preset === 'month') {
    filters.value.tgl_awal = startOfMonthStr()
  }
  fetchAudit(1)
}

const onDepotChange = () => {
  expandedKeys.value = new Set()
  fetchAudit(1)
}

const buildQueryParams = (page = 1, forceRefresh = false) => ({
  kd_bangsal: filters.value.kd_bangsal,
  tgl_awal: filters.value.tgl_awal,
  tgl_akhir: filters.value.tgl_akhir,
  kode_kategori: filters.value.kode_kategori || undefined,
  kode_golongan: filters.value.kode_golongan || undefined,
  keyword: filters.value.keyword?.trim() || undefined,
  status_filter: filters.value.status_filter,
  sort_by: filters.value.sort_by,
  sort_dir: filters.value.sort_dir,
  group_by: groupByBatch.value ? 'batch' : 'item',
  page,
  limit: pagination.value.per_page,
  force_refresh: forceRefresh ? 1 : undefined
})

const fetchAttributes = async () => {
  try {
    const res = await auditStokService.getAttributes()
    if (res.data?.success) {
      const d = res.data.data
      depots.value = d.depots || []
      kategoriList.value = d.kategori || []
      golonganList.value = d.golongan || []
      batchModeDetected.value = !!d.batch_mode_detected
      attributesLoaded.value = true

      // Pick default active pharmacy depot
      const defaultDepot =
        depots.value.find(x => x.kd_bangsal === 'RM5') ||
        depots.value.find(x => x.kd_bangsal === 'RM') ||
        depots.value.find(x => /apotek|farmasi|gudang/i.test(x.nm_bangsal)) ||
        depots.value[0]

      if (defaultDepot) {
        filters.value.kd_bangsal = defaultDepot.kd_bangsal
      }
    }
  } catch (err) {
    console.error('Gagal memuat atribut audit stok:', err)
    Swal.fire('Error', 'Gagal memuat daftar depo & filter farmasi.', 'error')
  }
}

const fetchAudit = async (page = 1, forceRefresh = false) => {
  if (!filters.value.kd_bangsal) return
  loading.value = true
  try {
    const res = await auditStokService.getSummary(buildQueryParams(page, forceRefresh))
    if (res.data?.success) {
      meta.value = res.data.meta || {}
      kpi.value = res.data.kpi || kpi.value
      const paged = res.data.data || {}
      items.value = paged.data || []
      pagination.value = {
        current_page: paged.current_page || 1,
        last_page: paged.last_page || 1,
        per_page: paged.per_page || pagination.value.per_page,
        total: paged.total || 0
      }
    }
  } catch (err) {
    console.error('Gagal memuat audit stok:', err)
    Swal.fire('Error', err.response?.data?.message || 'Gagal memuat data audit stok.', 'error')
  } finally {
    loading.value = false
  }
}

const handleExportCsv = async () => {
  if (!filters.value.kd_bangsal) return
  exporting.value = true
  try {
    const res = await auditStokService.exportCsv(buildQueryParams(1, false))
    const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute(
      'download',
      `audit_stok_${filters.value.kd_bangsal}_${filters.value.tgl_awal}_${filters.value.tgl_akhir}.csv`
    )
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  } catch (err) {
    console.error('Gagal export CSV:', err)
    Swal.fire('Error', 'Gagal mengunduh file CSV.', 'error')
  } finally {
    exporting.value = false
  }
}

// Level 2: Trace Modal
const openTraceModal = async (row) => {
  traceModal.value.open = true
  traceModal.value.selectedRow = row
  traceModal.value.activeTab = 'timeline'
  traceModal.value.onlyAnomalies = false
  traceModal.value.highlightIdx = null
  traceModal.value.selectedBatchKey =
    row.no_batch || row.no_faktur ? `${row.no_batch || ''}|${row.no_faktur || ''}` : ''
  await loadTraceData(row.kode_brng, row.no_batch || null, row.no_faktur || null)
}

const loadTraceData = async (kodeBrng, noBatch = null, noFaktur = null) => {
  traceModal.value.loading = true
  try {
    const res = await auditStokService.getTrace({
      kode_brng: kodeBrng,
      kd_bangsal: filters.value.kd_bangsal,
      tgl_awal: filters.value.tgl_awal,
      tgl_akhir: filters.value.tgl_akhir,
      no_batch: noBatch || undefined,
      no_faktur: noFaktur || undefined
    })
    if (res.data?.success) {
      traceModal.value.data = res.data.data
    }
  } catch (err) {
    console.error('Gagal memuat trace stok:', err)
    Swal.fire('Error', err.response?.data?.message || 'Gagal melacak perjalanan stok barang.', 'error')
  } finally {
    traceModal.value.loading = false
  }
}

const onTraceBatchChange = () => {
  const row = traceModal.value.selectedRow
  if (!row) return
  if (!traceModal.value.selectedBatchKey) {
    loadTraceData(row.kode_brng, null, null)
  } else {
    const [noBatch, noFaktur] = traceModal.value.selectedBatchKey.split('|')
    loadTraceData(row.kode_brng, noBatch || null, noFaktur || null)
  }
}

const jumpToFirstAnomaly = async () => {
  const idx = traceModal.value.data?.anomalies?.first_anomaly_index
  if (idx === null || idx === undefined) return
  traceModal.value.activeTab = 'timeline'
  traceModal.value.onlyAnomalies = false
  traceModal.value.highlightIdx = idx
  await nextTick()
  const el = document.getElementById(`trace-row-${idx}`)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

const closeTraceModal = () => {
  traceModal.value.open = false
  traceModal.value.data = null
}

onMounted(async () => {
  await fetchAttributes()
  await fetchAudit(1)
})
</script>

<style scoped>
.audit-stok-page {
  padding-bottom: 1.5rem;
}
.page-title {
  font-size: 1.35rem;
  font-weight: 700;
}
.page-subtitle {
  font-size: 0.85rem;
}
.filter-card {
  overflow: visible;
  z-index: 20;
}
.btn-xs {
  padding: 0.15rem 0.45rem;
  font-size: 0.75rem;
}
.bg-purple {
  background-color: #6f42c1 !important;
}
.bg-purple-subtle {
  background-color: #f3ecff !important;
}
.text-purple {
  color: #6f42c1 !important;
}

/* KPI Cards */
.kpi-card {
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  border: 2px solid transparent !important;
}
.kpi-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 0.35rem 0.9rem rgba(0, 0, 0, 0.08) !important;
}
.kpi-active {
  border-color: #0d6efd !important;
}
.kpi-active-success {
  border-color: #198754 !important;
}
.kpi-active-danger {
  border-color: #dc3545 !important;
}
.kpi-label {
  font-size: 0.78rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}
.kpi-value {
  font-size: 1.4rem;
  font-weight: 700;
  line-height: 1.25;
}
.kpi-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
}

/* Table */
.audit-table {
  font-size: 0.84rem;
}
.audit-table th {
  font-size: 0.76rem;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.table-danger-soft {
  background-color: rgba(220, 53, 69, 0.04);
}
.rp-sub {
  font-size: 0.72rem;
  color: #6c757d;
}
.breakdown-chip {
  background: #fff;
  border: 1px solid #dee2e6;
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 0.78rem;
}

/* Level 2 Slide-over Drawer */
.trace-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  z-index: 1055;
  display: flex;
  justify-content: flex-end;
}
.trace-drawer {
  width: min(1100px, 96vw);
  height: 100vh;
  background: #fff;
  display: flex;
  flex-direction: column;
  animation: slideIn 0.2s ease-out;
}
@keyframes slideIn {
  from { transform: translateX(30px); opacity: 0.6; }
  to { transform: translateX(0); opacity: 1; }
}
.trace-body {
  overflow-y: auto;
  flex: 1;
}
.trace-table-wrap {
  max-height: 55vh;
  overflow-y: auto;
}

/* Visual Flow Bar */
.flow-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 10px;
  padding: 10px 12px;
}
.flow-step {
  flex: 1 1 85px;
  background: #fff;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 6px 8px;
  text-align: center;
}
.flow-label {
  font-size: 0.68rem;
  text-transform: uppercase;
  color: #6c757d;
  font-weight: 600;
}
.flow-val {
  font-size: 1rem;
  font-weight: 700;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.flow-op {
  font-weight: 700;
  color: #adb5bd;
  font-size: 0.9rem;
}
.flow-miss {
  background: #dc3545;
  color: #fff;
  border-color: #dc3545;
}
.flow-miss .flow-label {
  color: rgba(255, 255, 255, 0.85);
}
.flow-klop {
  background: #198754;
  color: #fff;
  border-color: #198754;
}
.flow-klop .flow-label {
  color: rgba(255, 255, 255, 0.85);
}

.row-jump-highlight {
  outline: 2px solid #dc3545;
  outline-offset: -2px;
}

:deep(.style-chooser-sm .vs__dropdown-toggle) {
  min-height: 31px;
  padding: 0 4px;
  font-size: 0.85rem;
}
</style>
