<template>
  <div class="satusehat-patient-view">
    <!-- Header -->
    <div class="page-header d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
      <div class="header-text">
        <h2 class="page-title mb-1 fw-bold text-slate-800">
          <i class="fas fa-id-card-clip text-primary me-2"></i>Monitoring Pasien &amp; Bayi (SATUSEHAT)
        </h2>
        <p class="page-subtitle text-secondary mb-0 small">
          Pemetaan IHS Number pasien (NIK &amp; NIK Ibu), generate IHS bayi baru lahir, dan status sinkronisasi Encounter
        </p>
      </div>
      <button class="btn btn-sm btn-light border shadow-sm" @click="refreshAll" :disabled="loading">
        <i class="fas fa-sync-alt me-1" :class="{ 'fa-spin': loading }"></i> Refresh
      </button>
    </div>

    <!-- KPI Summary Cards -->
    <div class="row g-2 g-md-3 mb-4">
      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-primary-subtle text-primary">
            <i class="fas fa-address-book"></i>
          </div>
          <div class="kpi-info">
            <span class="kpi-label">Total IHS Terpetakan</span>
            <div class="kpi-value text-slate-800">{{ summary.total_mapped }}</div>
            <span class="kpi-sub text-muted">NIK: {{ summary.mapped_nik }} • Bayi: {{ summary.mapped_bayi }}</span>
          </div>
        </div>
      </div>

      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-info-subtle text-info">
            <i class="fas fa-baby"></i>
          </div>
          <div class="kpi-info">
            <span class="kpi-label">IHS Bayi (NIK Ibu)</span>
            <div class="kpi-value text-info">{{ summary.mapped_bayi }}</div>
            <span class="kpi-sub text-muted">RelatedPerson: {{ summary.with_related_person }}</span>
          </div>
        </div>
      </div>

      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-warning-subtle text-warning-emphasis">
            <i class="fas fa-clock"></i>
          </div>
          <div class="kpi-info">
            <span class="kpi-label">Bayi Belum Punya IHS</span>
            <div class="kpi-value text-warning-emphasis">{{ summary.bayi_periode_belum }}</div>
            <span class="kpi-sub text-muted">Periode: {{ summary.bayi_periode_mapped }}/{{ summary.bayi_periode_total }} bayi</span>
          </div>
        </div>
      </div>

      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-danger-subtle text-danger">
            <i class="fas fa-user-times"></i>
          </div>
          <div class="kpi-info">
            <span class="kpi-label">NIK Bermasalah</span>
            <div class="kpi-value text-danger">{{ summary.unsynced_total }}</div>
            <span class="kpi-sub text-muted">Dari error log Encounter</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Navigation Tabs -->
    <ul class="nav nav-pills patient-tabs gap-2 mb-3">
      <li class="nav-item">
        <button
          class="nav-link d-flex align-items-center gap-2"
          :class="{ active: activeTab === 'babies' }"
          @click="switchTab('babies')"
        >
          <i class="fas fa-baby"></i>
          <span>Pasien Bayi (NIK Ibu)</span>
          <span v-if="summary.bayi_periode_belum > 0" class="badge rounded-pill bg-warning text-dark">
            {{ summary.bayi_periode_belum }}
          </span>
        </button>
      </li>
      <li class="nav-item">
        <button
          class="nav-link d-flex align-items-center gap-2"
          :class="{ active: activeTab === 'mapped' }"
          @click="switchTab('mapped')"
        >
          <i class="fas fa-check-circle"></i>
          <span>Monitoring IHS Terpetakan</span>
          <span class="badge rounded-pill" :class="activeTab === 'mapped' ? 'bg-white text-primary' : 'bg-light text-dark border'">
            {{ summary.total_mapped }}
          </span>
        </button>
      </li>
      <li class="nav-item">
        <button
          class="nav-link d-flex align-items-center gap-2"
          :class="{ active: activeTab === 'unsynced' }"
          @click="switchTab('unsynced')"
        >
          <i class="fas fa-exclamation-triangle"></i>
          <span>Pasien Unsynced (NIK)</span>
          <span v-if="summary.unsynced_total > 0" class="badge rounded-pill bg-danger text-white">
            {{ summary.unsynced_total }}
          </span>
        </button>
      </li>
    </ul>

    <!-- ==================== TAB 1: PASIEN BAYI (NIK IBU) ==================== -->
    <div v-show="activeTab === 'babies'">
      <!-- Filter Bar -->
      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body py-3">
          <div class="row g-2 align-items-end">
            <div class="col-6 col-md-2">
              <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Tgl Mulai</label>
              <input type="date" class="form-control form-control-sm" v-model="babyFilters.tglAwal" @change="onBabyDateChange">
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Tgl Akhir</label>
              <input type="date" class="form-control form-control-sm" v-model="babyFilters.tglAkhir" @change="onBabyDateChange">
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Status IHS</label>
              <select class="form-select form-select-sm" v-model="babyFilters.status" @change="fetchBabies(true)">
                <option value="">Semua Status</option>
                <option value="belum">Belum Punya IHS</option>
                <option value="sudah">Sudah Punya IHS</option>
              </select>
            </div>
            <div class="col-6 col-md-3">
              <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Cari Bayi / Ibu / RM / IHS</label>
              <input
                type="text"
                class="form-control form-control-sm"
                v-model="babyFilters.keyword"
                placeholder="Nama bayi, RM, nama ibu..."
                @keyup.enter="fetchBabies(true)"
              >
            </div>
            <div class="col-12 col-md-3 d-flex gap-1.5">
              <button class="btn btn-sm btn-primary flex-fill" @click="fetchBabies(true)">
                <i class="fas fa-search me-1"></i> Filter
              </button>
              <button
                class="btn btn-sm btn-success flex-fill text-nowrap"
                :disabled="batchRunning"
                @click="runBatchSyncBabies"
                title="Generate / tautkan IHS + RelatedPerson otomatis (maks. 25 bayi per klik, skip otomatis kembar & kelurahan tidak cocok)"
              >
                <span v-if="batchRunning" class="spinner-border spinner-border-sm me-1"></span>
                <i v-else class="fas fa-bolt me-1"></i> Auto-Sync Batch
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Table Babies -->
      <div class="card border-0 shadow-sm">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover table-custom align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-3">No. RM / Kunjungan</th>
                  <th>Data Bayi</th>
                  <th>Data Ibu (SIMRS)</th>
                  <th>Status IHS &amp; Encounter</th>
                  <th class="text-center pe-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="loading">
                  <td colspan="5" class="text-center py-5">
                    <div class="spinner-border text-primary" role="status"></div>
                    <p class="text-muted mt-2 mb-0 small">Memuat data pasien bayi...</p>
                  </td>
                </tr>
                <tr v-else-if="babies.length === 0">
                  <td colspan="5" class="text-center py-5 text-muted">
                    <i class="fas fa-baby fa-2x mb-2 opacity-50 d-block"></i>
                    Tidak ada data pasien bayi pada filter ini.
                  </td>
                </tr>
                <tr v-for="b in babies" :key="b.no_rkm_medis" v-else>
                  <td class="ps-3">
                    <span class="badge bg-light text-primary border fw-bold">{{ b.no_rkm_medis }}</span>
                    <div class="text-xs text-muted mt-1 font-monospace">{{ b.last_no_rawat }}</div>
                    <div class="text-xs text-muted">{{ b.last_tgl_registrasi }}</div>
                  </td>
                  <td>
                    <div class="fw-bold text-dark text-uppercase">{{ b.nm_pasien }}</div>
                    <div class="text-xs text-muted">
                      {{ b.jk === 'L' ? 'Laki-laki' : 'Perempuan' }} • Lahir: {{ b.tgl_lahir }}
                      <span v-if="b.anakke" class="ms-1">• Anak ke-{{ b.anakke }}</span>
                    </div>
                    <div v-if="b.no_ktp && b.no_ktp !== '-'" class="text-xs text-secondary mt-0.5">
                      KTP di SIMRS: <span class="font-monospace">{{ b.no_ktp }}</span>
                    </div>
                  </td>
                  <td>
                    <div class="fw-semibold text-dark small">{{ b.nama_ibu_simrs || b.nm_ibu || '-' }}</div>
                    <div v-if="b.nik_ibu_simrs" class="text-xs text-success">
                      <i class="fas fa-link me-1"></i>NIK Ibu (Ranap Gabung): <span class="font-monospace fw-semibold">{{ b.nik_ibu_simrs }}</span>
                    </div>
                    <div v-else-if="b.nik_referensi" class="text-xs text-muted">
                      NIK Ref: <span class="font-monospace">{{ b.nik_referensi }}</span>
                    </div>
                    <div v-else class="text-xs text-warning-emphasis">
                      <i class="fas fa-info-circle me-1"></i>NIK Ibu belum terdeteksi otomatis
                    </div>
                  </td>
                  <td>
                    <div v-if="b.ihs_number" class="d-flex flex-column gap-1">
                      <div class="d-flex align-items-center gap-1 flex-wrap">
                        <span class="badge bg-success-subtle text-success border font-monospace">
                          <i class="fas fa-check-circle me-1"></i>{{ b.ihs_number }}
                        </span>
                        <span class="badge bg-info-subtle text-info border" style="font-size: 0.68rem;">
                          {{ b.tipe_identitas === 'nik_ibu' ? 'NIK Ibu' : 'NIK' }}
                        </span>
                        <span v-if="b.multiple_birth > 0" class="badge bg-secondary-subtle text-secondary border" style="font-size: 0.68rem;">
                          Kembar #{{ b.multiple_birth }}
                        </span>
                      </div>
                      <div class="d-flex align-items-center gap-1 flex-wrap">
                        <span v-if="b.related_person_id" class="badge bg-light text-secondary border" style="font-size: 0.66rem;" :title="b.related_person_id">
                          <i class="fas fa-user-friends me-1 text-primary"></i>RelatedPerson OK
                        </span>
                        <span v-if="b.last_id_encounter" class="badge bg-primary-subtle text-primary border" style="font-size: 0.66rem;">
                          <i class="fas fa-hospital me-1"></i>Encounter Synced
                        </span>
                        <span v-else class="badge bg-warning-subtle text-warning-emphasis border" style="font-size: 0.66rem;">
                          Encounter Belum Sync
                        </span>
                      </div>
                    </div>
                    <span v-else class="badge bg-danger-subtle text-danger border">
                      <i class="fas fa-times-circle me-1"></i>Belum Ada IHS
                    </span>
                  </td>
                  <td class="text-center pe-3">
                    <div class="d-flex justify-content-center gap-1 flex-wrap">
                      <button
                        v-if="!b.ihs_number"
                        class="btn btn-sm btn-primary rounded-pill px-3"
                        @click="openBabyModal(b)"
                      >
                        <i class="fas fa-baby me-1"></i> Generate IHS
                      </button>
                      <template v-else>
                        <button
                          v-if="!b.last_id_encounter && b.last_no_rawat"
                          class="btn btn-sm btn-outline-primary rounded-pill px-2.5"
                          :disabled="syncingRawat === b.last_no_rawat"
                          @click="syncEncounterNow(b.last_no_rawat)"
                        >
                          <span v-if="syncingRawat === b.last_no_rawat" class="spinner-border spinner-border-sm me-1"></span>
                          <i v-else class="fas fa-paper-plane me-1"></i> Sync Encounter
                        </button>
                        <button
                          class="btn btn-sm btn-light border rounded-pill px-2"
                          title="Ubah / Re-generate IHS Bayi"
                          @click="openBabyModal(b)"
                        >
                          <i class="fas fa-edit text-secondary"></i>
                        </button>
                      </template>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Pagination Babies -->
        <div class="card-footer bg-white border-top-0 py-3" v-if="babyPagination.total > 0">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div class="text-muted small">
              Menampilkan <strong>{{ babyPagination.from || 0 }}</strong>–<strong>{{ babyPagination.to || 0 }}</strong> dari <strong>{{ babyPagination.total }}</strong> bayi
            </div>
            <nav v-if="babyPagination.last_page > 1">
              <ul class="pagination pagination-sm mb-0">
                <li class="page-item" :class="{ disabled: babyPagination.current_page === 1 }">
                  <button class="page-link" @click="changeBabyPage(babyPagination.current_page - 1)"><i class="fas fa-chevron-left"></i></button>
                </li>
                <li class="page-item" v-for="p in getPageNumbers(babyPagination)" :key="p" :class="{ active: p === babyPagination.current_page }">
                  <button class="page-link" @click="changeBabyPage(p)">{{ p }}</button>
                </li>
                <li class="page-item" :class="{ disabled: babyPagination.current_page === babyPagination.last_page }">
                  <button class="page-link" @click="changeBabyPage(babyPagination.current_page + 1)"><i class="fas fa-chevron-right"></i></button>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== TAB 2: MONITORING IHS TERPETAKAN ==================== -->
    <div v-show="activeTab === 'mapped'">
      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body py-3">
          <div class="row g-2 align-items-end">
            <div class="col-6 col-md-3">
              <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Tipe Identitas</label>
              <select class="form-select form-select-sm" v-model="mappedFilters.tipe_identitas" @change="fetchMapped(true)">
                <option value="">Semua Tipe</option>
                <option value="nik_ibu">NIK Ibu (Pasien Bayi)</option>
                <option value="nik">NIK Pasien (Dewasa/Anak)</option>
              </select>
            </div>
            <div class="col-6 col-md-7">
              <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Cari RM / Nama / IHS Number / NIK Referensi</label>
              <input
                type="text"
                class="form-control form-control-sm"
                v-model="mappedFilters.keyword"
                placeholder="Ketik No. RM, Nama, IHS (P...), atau NIK..."
                @keyup.enter="fetchMapped(true)"
              >
            </div>
            <div class="col-12 col-md-2">
              <button class="btn btn-sm btn-primary w-100" @click="fetchMapped(true)">
                <i class="fas fa-search me-1"></i> Cari
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover table-custom align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-3">No. RM</th>
                  <th>Nama Pasien</th>
                  <th>IHS Number</th>
                  <th>Tipe &amp; NIK Referensi</th>
                  <th>Status Encounter Terakhir</th>
                  <th>Diperbarui</th>
                  <th class="text-center pe-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="loading">
                  <td colspan="7" class="text-center py-5">
                    <div class="spinner-border text-primary" role="status"></div>
                    <p class="text-muted mt-2 mb-0 small">Memuat monitoring mapping IHS...</p>
                  </td>
                </tr>
                <tr v-else-if="mappedItems.length === 0">
                  <td colspan="7" class="text-center py-5 text-muted">
                    <i class="fas fa-database fa-2x mb-2 opacity-50 d-block"></i>
                    Belum ada data mapping IHS pasien tersimpan. Data akan terisi otomatis saat sync Encounter atau saat generate IHS Bayi.
                  </td>
                </tr>
                <tr v-for="m in mappedItems" :key="m.no_rkm_medis" v-else>
                  <td class="ps-3">
                    <span class="badge bg-light text-primary border fw-bold">{{ m.no_rkm_medis }}</span>
                  </td>
                  <td>
                    <div class="fw-bold text-dark text-uppercase">{{ m.nm_pasien || '-' }}</div>
                    <div class="text-xs text-muted">
                      {{ m.jk === 'L' ? 'Laki-laki' : 'Perempuan' }} • {{ m.tgl_lahir || '-' }}
                    </div>
                  </td>
                  <td>
                    <div class="d-flex align-items-center gap-1">
                      <span class="badge bg-success-subtle text-success border font-monospace">{{ m.ihs_number }}</span>
                      <button class="btn btn-link btn-sm p-0 text-muted" title="Salin IHS" @click="copyText(m.ihs_number)">
                        <i class="fas fa-copy"></i>
                      </button>
                    </div>
                    <div v-if="m.related_person_id" class="text-xs text-muted mt-0.5">
                      <i class="fas fa-user-friends text-primary me-1"></i>RelatedPerson OK
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge rounded-pill"
                      :class="m.tipe_identitas === 'nik_ibu' ? 'bg-info-subtle text-info border' : 'bg-primary-subtle text-primary border'"
                    >
                      {{ m.tipe_identitas === 'nik_ibu' ? 'NIK Ibu (Bayi)' : 'NIK Pasien' }}
                    </span>
                    <span v-if="m.multiple_birth > 0" class="badge bg-secondary-subtle text-secondary border ms-1">
                      Kembar #{{ m.multiple_birth }}
                    </span>
                    <div class="text-xs text-muted font-monospace mt-1">{{ m.nik_referensi || '-' }}</div>
                  </td>
                  <td>
                    <div v-if="m.last_no_rawat" class="text-xs font-monospace text-dark">{{ m.last_no_rawat }}</div>
                    <span v-if="m.last_id_encounter" class="badge bg-success-subtle text-success border" style="font-size: 0.68rem;">
                      <i class="fas fa-check me-1"></i>Synced
                    </span>
                    <span v-else-if="m.last_no_rawat" class="badge bg-warning-subtle text-warning-emphasis border" style="font-size: 0.68rem;">
                      Belum Sync
                    </span>
                    <span v-else class="text-xs text-muted">-</span>
                  </td>
                  <td class="text-xs text-muted text-nowrap">{{ formatDateTime(m.updated_at) }}</td>
                  <td class="text-center pe-3">
                    <div class="d-flex justify-content-center gap-1">
                      <button
                        v-if="m.last_no_rawat && !m.last_id_encounter"
                        class="btn btn-sm btn-outline-primary rounded-pill px-2.5"
                        :disabled="syncingRawat === m.last_no_rawat"
                        @click="syncEncounterNow(m.last_no_rawat)"
                      >
                        <span v-if="syncingRawat === m.last_no_rawat" class="spinner-border spinner-border-sm"></span>
                        <i v-else class="fas fa-paper-plane"></i>
                      </button>
                      <button
                        class="btn btn-sm btn-outline-danger rounded-pill px-2"
                        title="Hapus Mapping Lokal"
                        @click="confirmDeleteMapping(m)"
                      >
                        <i class="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card-footer bg-white border-top-0 py-3" v-if="mappedPagination.total > 0">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div class="text-muted small">
              Menampilkan <strong>{{ mappedPagination.from || 0 }}</strong>–<strong>{{ mappedPagination.to || 0 }}</strong> dari <strong>{{ mappedPagination.total }}</strong> mapping
            </div>
            <nav v-if="mappedPagination.last_page > 1">
              <ul class="pagination pagination-sm mb-0">
                <li class="page-item" :class="{ disabled: mappedPagination.current_page === 1 }">
                  <button class="page-link" @click="changeMappedPage(mappedPagination.current_page - 1)"><i class="fas fa-chevron-left"></i></button>
                </li>
                <li class="page-item" v-for="p in getPageNumbers(mappedPagination)" :key="p" :class="{ active: p === mappedPagination.current_page }">
                  <button class="page-link" @click="changeMappedPage(p)">{{ p }}</button>
                </li>
                <li class="page-item" :class="{ disabled: mappedPagination.current_page === mappedPagination.last_page }">
                  <button class="page-link" @click="changeMappedPage(mappedPagination.current_page + 1)"><i class="fas fa-chevron-right"></i></button>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== TAB 3: PASIEN UNSYNCED (NIK BERMASALAH) ==================== -->
    <div v-show="activeTab === 'unsynced'">
      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body py-3">
          <div class="row g-2 align-items-end">
            <div class="col-6 col-md-2">
              <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Tgl Kunjungan Mulai</label>
              <input type="date" class="form-control form-control-sm" v-model="filters.tglAwal" @change="fetchUnsynced(true)">
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Tgl Kunjungan Akhir</label>
              <input type="date" class="form-control form-control-sm" v-model="filters.tglAkhir" @change="fetchUnsynced(true)">
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Status NIK</label>
              <select class="form-select form-select-sm" v-model="filters.status_nik" @change="fetchUnsynced(true)">
                <option value="">Semua Status NIK</option>
                <option value="valid16">NIK 16 Digit (Siap Batch)</option>
                <option value="invalid">NIK Kosong / Tidak Valid</option>
              </select>
            </div>
            <div class="col-6 col-md-3">
              <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Cari Pasien (Nama / RM / NIK)</label>
              <input
                type="text"
                class="form-control form-control-sm"
                v-model="filters.keyword"
                placeholder="Nama, No. RM, atau NIK..."
                @keyup.enter="fetchUnsynced(true)"
              >
            </div>
            <div class="col-12 col-md-3 d-flex gap-1.5">
              <button class="btn btn-sm btn-primary flex-fill" @click="fetchUnsynced(true)">
                <i class="fas fa-search me-1"></i> Filter
              </button>
              <button
                class="btn btn-sm btn-success flex-fill text-nowrap"
                :disabled="batchRunning"
                @click="runBatchSyncNonBabies"
                title="Cari / generate IHS otomatis untuk pasien NIK 16 digit valid sesuai filter (maks. 25 pasien per klik)"
              >
                <span v-if="batchRunning" class="spinner-border spinner-border-sm me-1"></span>
                <i v-else class="fas fa-bolt me-1"></i> Auto-Sync Batch
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover table-custom align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-3">No. RM</th>
                  <th>Nama Pasien</th>
                  <th>NIK / No. KTP</th>
                  <th>No. HP / Telepon</th>
                  <th>Alamat</th>
                  <th class="text-center pe-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="loading">
                  <td colspan="6" class="text-center py-5">
                    <div class="spinner-border text-primary" role="status"></div>
                    <p class="text-muted mt-2 mb-0 small">Memuat data pasien...</p>
                  </td>
                </tr>
                <tr v-else-if="items.length === 0">
                  <td colspan="6" class="text-center py-5">
                    <i class="fas fa-user-check fa-3x text-muted mb-3 opacity-50 d-block"></i>
                    <h6 class="text-muted">Tidak ada pasien dengan NIK bermasalah</h6>
                  </td>
                </tr>
                <tr v-for="(item, index) in items" :key="index" v-else>
                  <td class="ps-3">
                    <span class="badge bg-light text-primary border fw-bold">{{ item.no_rkm_medis }}</span>
                    <div v-if="item.last_tgl_registrasi" class="text-xs text-muted mt-1">{{ item.last_tgl_registrasi }}</div>
                  </td>
                  <td>
                    <span class="fw-bold text-dark d-block mb-0.5 text-uppercase">{{ item.nm_pasien }}</span>
                    <span class="text-xs text-muted">
                      {{ item.jk === 'L' ? 'Laki-laki' : 'Perempuan' }} • {{ item.tgl_lahir }}
                    </span>
                  </td>
                  <td>
                    <span :class="item.no_ktp && item.no_ktp !== '-' ? 'text-dark font-monospace' : 'text-danger italic'">
                      {{ item.no_ktp && item.no_ktp !== '-' ? item.no_ktp : 'NIK Kosong' }}
                    </span>
                  </td>
                  <td>
                    <span class="text-sm text-dark">
                      <i class="fas fa-phone-alt me-1 text-muted text-xs"></i> {{ item.no_tlp || '-' }}
                    </span>
                  </td>
                  <td>
                    <span class="text-xs text-muted d-block text-truncate" style="max-width: 240px;" :title="item.alamat">
                      {{ item.alamat || '-' }}
                    </span>
                  </td>
                  <td class="text-center pe-3">
                    <div class="d-flex justify-content-center gap-1 flex-wrap">
                      <button class="btn btn-sm btn-outline-success rounded-pill px-2.5" @click="openRegisterModal(item)">
                        <i class="fas fa-user-plus me-1"></i> Register NIK
                      </button>
                      <button class="btn btn-sm btn-outline-info rounded-pill px-2.5" @click="openBabyModal(item)">
                        <i class="fas fa-baby me-1"></i> NIK Ibu
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card-footer bg-white border-top-0 py-3" v-if="pagination.total > 0">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div class="text-muted small">
              Menampilkan <strong>{{ pagination.from || 0 }}</strong>–<strong>{{ pagination.to || 0 }}</strong> dari <strong>{{ pagination.total }}</strong> data
            </div>
            <nav v-if="pagination.last_page > 1">
              <ul class="pagination pagination-sm mb-0">
                <li class="page-item" :class="{ disabled: pagination.current_page === 1 }">
                  <button class="page-link" @click="changePage(pagination.current_page - 1)"><i class="fas fa-chevron-left"></i></button>
                </li>
                <li class="page-item" v-for="p in getPageNumbers(pagination)" :key="p" :class="{ active: p === pagination.current_page }">
                  <button class="page-link" @click="changePage(p)">{{ p }}</button>
                </li>
                <li class="page-item" :class="{ disabled: pagination.current_page === pagination.last_page }">
                  <button class="page-link" @click="changePage(pagination.current_page + 1)"><i class="fas fa-chevron-right"></i></button>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL: HASIL BATCH AUTO-SYNC ==================== -->
    <div class="modal fade" id="batchResultModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header bg-dark text-white">
            <h5 class="modal-title fw-bold">
              <i class="fas fa-bolt text-warning me-2"></i>{{ batchResult.title }}
            </h5>
            <button type="button" class="btn-close btn-close-white" @click="closeBatchModal"></button>
          </div>
          <div class="modal-body p-3 bg-light">
            <div class="row g-2 mb-3 text-center">
              <div class="col-3">
                <div class="bg-white rounded border p-2">
                  <div class="text-xs text-muted fw-bold">DIBUAT</div>
                  <div class="fs-5 fw-bold text-success">{{ batchResult.summary.created }}</div>
                </div>
              </div>
              <div class="col-3">
                <div class="bg-white rounded border p-2">
                  <div class="text-xs text-muted fw-bold">DITAUTKAN</div>
                  <div class="fs-5 fw-bold text-primary">{{ batchResult.summary.linked }}</div>
                </div>
              </div>
              <div class="col-3">
                <div class="bg-white rounded border p-2">
                  <div class="text-xs text-muted fw-bold">DILEWATI</div>
                  <div class="fs-5 fw-bold text-warning-emphasis">{{ batchResult.summary.skipped }}</div>
                </div>
              </div>
              <div class="col-3">
                <div class="bg-white rounded border p-2">
                  <div class="text-xs text-muted fw-bold">GAGAL</div>
                  <div class="fs-5 fw-bold text-danger">{{ batchResult.summary.failed }}</div>
                </div>
              </div>
            </div>

            <div class="table-responsive bg-white rounded border">
              <table class="table table-sm table-hover align-middle mb-0" style="font-size: 0.8rem;">
                <thead class="table-light">
                  <tr>
                    <th class="ps-2">No. RM</th>
                    <th>Nama Pasien</th>
                    <th>Status</th>
                    <th>IHS / Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!batchResult.details.length">
                    <td colspan="4" class="text-center py-4 text-muted">Tidak ada data yang perlu diproses pada periode ini.</td>
                  </tr>
                  <tr v-for="(d, idx) in batchResult.details" :key="idx">
                    <td class="ps-2 font-monospace fw-bold text-primary">{{ d.no_rkm_medis }}</td>
                    <td class="fw-semibold">{{ d.nm_pasien }}</td>
                    <td>
                      <span v-if="d.status === 'created'" class="badge bg-success">Dibuat</span>
                      <span v-else-if="d.status === 'linked'" class="badge bg-primary">Ditautkan</span>
                      <span v-else-if="d.status === 'skipped'" class="badge bg-warning text-dark">Dilewati</span>
                      <span v-else class="badge bg-danger">Gagal</span>
                    </td>
                    <td>
                      <div v-if="d.ihs_number">
                        <span class="badge bg-success-subtle text-success border font-monospace me-1">{{ d.ihs_number }}</span>
                        <span v-if="d.related_person_id" class="badge bg-info-subtle text-info border" style="font-size: 0.68rem;">RelatedPerson OK</span>
                      </div>
                      <div class="text-muted" style="font-size: 0.75rem;">{{ d.reason }}</div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div class="modal-footer bg-white border-top">
            <button type="button" class="btn btn-sm btn-primary px-4" @click="closeBatchModal">Tutup</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL: GENERATE / TAUTKAN IHS BAYI (NIK IBU) ==================== -->
    <div class="modal fade" id="registerBabyModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header bg-primary text-white">
            <h5 class="modal-title fw-bold">
              <i class="fas fa-baby me-2"></i>Generate / Tautkan IHS Pasien Bayi (NIK Ibu)
            </h5>
            <button type="button" class="btn-close btn-close-white" @click="closeBabyModal"></button>
          </div>
          <div class="modal-body p-4 bg-light">
            <!-- Step 1: Cari Eksisting di SATUSEHAT -->
            <div class="card border-0 shadow-sm mb-3">
              <div class="card-body">
                <div class="d-flex align-items-center justify-content-between mb-2">
                  <h6 class="fw-bold text-primary mb-0">
                    <i class="fas fa-search me-1"></i> Langkah 1: Cek IHS Bayi di SATUSEHAT (Cegah Duplikat)
                  </h6>
                  <span class="badge bg-light text-primary border">RM: {{ babyForm.no_rkm_medis }}</span>
                </div>
                <div class="row g-2 align-items-end">
                  <div class="col-md-5">
                    <label class="form-label small fw-bold mb-1">NIK Ibu Kandung (16 Digit) <span class="text-danger">*</span></label>
                    <input
                      type="text"
                      class="form-control form-control-sm font-monospace"
                      v-model="babyForm.nik_ibu"
                      maxlength="16"
                      placeholder="Masukkan 16 digit NIK Ibu"
                    >
                  </div>
                  <div class="col-md-3">
                    <label class="form-label small fw-bold mb-1">Tgl Lahir Bayi</label>
                    <input type="date" class="form-control form-control-sm" v-model="babyForm.tgl_lahir">
                  </div>
                  <div class="col-md-4">
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-primary w-100"
                      :disabled="searchingBaby || !babyForm.nik_ibu"
                      @click="searchBabyOnSatuSehat"
                    >
                      <span v-if="searchingBaby" class="spinner-border spinner-border-sm me-1"></span>
                      <i v-else class="fas fa-cloud-download-alt me-1"></i> Cek di SATUSEHAT
                    </button>
                  </div>
                </div>

                <!-- Hasil Pencarian SATUSEHAT -->
                <div v-if="babySearchDone" class="mt-3">
                  <div v-if="babySearchResults.length > 0" class="alert alert-success py-2 px-3 mb-0">
                    <div class="fw-bold small mb-2">
                      <i class="fas fa-check-circle me-1"></i> Ditemukan {{ babySearchResults.length }} data bayi di SATUSEHAT:
                    </div>
                    <div
                      v-for="res in babySearchResults"
                      :key="res.ihs_number"
                      class="d-flex flex-wrap justify-content-between align-items-center gap-2 bg-white rounded border p-2 mb-1"
                    >
                      <div class="small">
                        <span class="badge bg-success font-monospace me-1">{{ res.ihs_number }}</span>
                        <strong>{{ res.name }}</strong>
                        <span class="text-muted ms-1">({{ res.gender }} • {{ res.birthDate }} • Kembar: {{ res.multipleBirthInteger || 0 }})</span>
                      </div>
                      <button
                        type="button"
                        class="btn btn-sm btn-success rounded-pill px-3"
                        :disabled="submittingBaby"
                        @click="linkExistingBabyIhs(res)"
                      >
                        <i class="fas fa-link me-1"></i> Tautkan IHS Ini
                      </button>
                    </div>
                  </div>
                  <div v-else class="alert alert-info py-2 px-3 mb-0 small">
                    <i class="fas fa-info-circle me-1"></i> Belum ditemukan di SATUSEHAT. Silakan lengkapi data di bawah untuk <strong>Generate IHS Bayi Baru</strong>.
                  </div>
                </div>
              </div>
            </div>

            <!-- Step 2: Form Generate IHS Bayi Baru -->
            <form @submit.prevent="submitBabyRegistration">
              <div class="card border-0 shadow-sm">
                <div class="card-body">
                  <h6 class="fw-bold text-slate-800 border-bottom pb-2 mb-3">
                    <i class="fas fa-file-medical me-1 text-primary"></i> Langkah 2: Data Pasien Bayi &amp; Wilayah (POST /Patient `nik-ibu`)
                  </h6>
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label small fw-bold">Nama Bayi <span class="text-danger">*</span></label>
                      <input type="text" class="form-control form-control-sm" v-model="babyForm.nm_pasien" required>
                    </div>
                    <div class="col-md-3">
                      <label class="form-label small fw-bold">Jenis Kelamin <span class="text-danger">*</span></label>
                      <select class="form-select form-select-sm" v-model="babyForm.jk" required>
                        <option value="L">Laki-laki</option>
                        <option value="P">Perempuan</option>
                      </select>
                    </div>
                    <div class="col-md-3">
                      <label class="form-label small fw-bold">Kelahiran Kembar</label>
                      <select class="form-select form-select-sm" v-model.number="babyForm.multiple_birth">
                        <option :value="0">0 - Tunggal (Tidak Kembar)</option>
                        <option :value="1">1 - Kembar ke-1</option>
                        <option :value="2">2 - Kembar ke-2</option>
                        <option :value="3">3 - Kembar ke-3</option>
                        <option :value="4">4 - Kembar ke-4</option>
                      </select>
                    </div>

                    <div class="col-md-4">
                      <label class="form-label small fw-bold">Tempat Lahir (Kota)</label>
                      <input type="text" class="form-control form-control-sm" v-model="babyForm.tmp_lahir">
                    </div>
                    <div class="col-md-4">
                      <label class="form-label small fw-bold">Nama Ibu Kandung</label>
                      <input type="text" class="form-control form-control-sm" v-model="babyForm.nama_ibu">
                    </div>
                    <div class="col-md-4">
                      <label class="form-label small fw-bold">No. HP Ibu / Keluarga</label>
                      <input type="text" class="form-control form-control-sm" v-model="babyForm.no_tlp">
                    </div>

                    <!-- Wilayah Administrasi -->
                    <div class="col-12 mt-2">
                      <div class="small fw-bold text-primary border-bottom pb-1">
                        <i class="fas fa-map-marker-alt me-1"></i> Wilayah Administrasi (Auto-fill otomatis dari 6 digit awal NIK Ibu)
                      </div>
                    </div>

                    <div class="col-md-6">
                      <label class="form-label small fw-bold">Provinsi <span class="text-danger">*</span></label>
                      <v-select
                        v-model="babyForm.provinsi_kode"
                        :options="options.provinsi"
                        :reduce="p => p.code"
                        :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                        placeholder="Pilih Provinsi..."
                        @update:modelValue="onBabyProvinsiChange"
                        class="bg-white rounded"
                      />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label small fw-bold">Kabupaten / Kota <span class="text-danger">*</span></label>
                      <v-select
                        v-model="babyForm.kabupaten_kode"
                        :options="babyOptions.kabupaten"
                        :reduce="k => k.code"
                        :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                        placeholder="Pilih Kabupaten..."
                        @update:modelValue="onBabyKabupatenChange"
                        :disabled="!babyForm.provinsi_kode"
                        class="bg-white rounded"
                      />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label small fw-bold">Kecamatan <span class="text-danger">*</span></label>
                      <v-select
                        v-model="babyForm.kecamatan_kode"
                        :options="babyOptions.kecamatan"
                        :reduce="k => k.code"
                        :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                        placeholder="Pilih Kecamatan..."
                        @update:modelValue="onBabyKecamatanChange"
                        :disabled="!babyForm.kabupaten_kode"
                        class="bg-white rounded"
                      />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label small fw-bold">Kelurahan / Desa <span class="text-danger">*</span></label>
                      <v-select
                        v-model="babyForm.kelurahan_kode"
                        :options="babyOptions.kelurahan"
                        :reduce="k => k.code"
                        :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                        placeholder="Pilih Kelurahan..."
                        :disabled="!babyForm.kecamatan_kode"
                        class="bg-white rounded"
                      />
                    </div>

                    <div class="col-md-3">
                      <label class="form-label small fw-bold">RT</label>
                      <input type="text" class="form-control form-control-sm" v-model="babyForm.rt" placeholder="001">
                    </div>
                    <div class="col-md-3">
                      <label class="form-label small fw-bold">RW</label>
                      <input type="text" class="form-control form-control-sm" v-model="babyForm.rw" placeholder="002">
                    </div>
                    <div class="col-md-6">
                      <label class="form-label small fw-bold">Alamat Detail</label>
                      <input type="text" class="form-control form-control-sm" v-model="babyForm.alamat">
                    </div>

                    <div class="col-12">
                      <div class="form-check form-switch mt-1">
                        <input class="form-check-input" type="checkbox" id="chkRelatedPerson" v-model="babyForm.send_related_person">
                        <label class="form-check-label small fw-semibold text-dark" for="chkRelatedPerson">
                          Sekalian kirim resource <code>RelatedPerson</code> (menautkan profil Ibu Kandung / NMTH ke IHS Bayi)
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="modal-footer px-0 pb-0 pt-3 border-0 bg-transparent">
                <button type="button" class="btn btn-sm btn-light border" @click="closeBabyModal">Batal</button>
                <button type="submit" class="btn btn-sm btn-primary px-4" :disabled="submittingBaby">
                  <span v-if="submittingBaby" class="spinner-border spinner-border-sm me-1"></span>
                  <i v-else class="fas fa-baby me-1"></i> Generate IHS Bayi Baru
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL: REGISTER PASIEN NIK BIASA ==================== -->
    <div class="modal fade" id="registerPatientModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header bg-success text-white">
            <h5 class="modal-title fw-bold"><i class="fas fa-user-plus me-2"></i>Registrasi Pasien Baru SatuSehat (NIK)</h5>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" @click="closeModal"></button>
          </div>
          <div class="modal-body p-4 bg-light">
            <div class="alert alert-info border-0 shadow-sm mb-4 small">
              <i class="fas fa-info-circle me-1"></i>
              Lengkapi data berikut untuk mendaftarkan pasien ke SatuSehat.
              <strong>Provinsi, Kota, Kecamatan, dan Kelurahan</strong> adalah wajib untuk standar SatuSehat ID.
            </div>

            <form @submit.prevent="submitRegistration">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label small fw-bold">NIK / No. KTP</label>
                  <input type="text" class="form-control shadow-sm" v-model="form.no_ktp" required>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold">Nama Pasien</label>
                  <input type="text" class="form-control shadow-sm" v-model="form.nm_pasien" required>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold">No. Kartu Keluarga (KK)</label>
                  <input type="text" class="form-control shadow-sm" v-model="form.no_kk" placeholder="Opsional">
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold">No. Passport</label>
                  <input type="text" class="form-control shadow-sm" v-model="form.passport" placeholder="Opsional (untuk WNA)">
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold">Jenis Kelamin</label>
                  <select class="form-select shadow-sm" v-model="form.jk" required>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold">Tanggal Lahir</label>
                  <input type="date" class="form-control shadow-sm" v-model="form.tgl_lahir" required>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold">Tempat Lahir (Kota)</label>
                  <input type="text" class="form-control shadow-sm" v-model="form.tmp_lahir">
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold">Status Nikah</label>
                  <select class="form-select shadow-sm" v-model="form.stts_nikah">
                    <option value="BELUM MENIKAH">Belum Menikah</option>
                    <option value="MENIKAH">Menikah</option>
                    <option value="JANDA">Janda</option>
                    <option value="DUDA">Duda</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold">No. Telepon</label>
                  <input type="text" class="form-control shadow-sm" v-model="form.no_tlp">
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold">Email</label>
                  <input type="email" class="form-control shadow-sm" v-model="form.email">
                </div>

                <div class="col-12 mt-4">
                  <h6 class="fw-bold border-bottom pb-2 mb-3 text-success"><i class="fas fa-map-marker-alt me-2"></i>Wilayah Administrasi</h6>
                </div>

                <div class="col-md-6">
                  <label class="form-label small fw-bold">Provinsi</label>
                  <v-select
                    v-model="form.provinsi_kode"
                    :options="options.provinsi"
                    :reduce="p => p.code"
                    :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                    placeholder="Pilih Provinsi..."
                    @update:modelValue="onProvinsiChange"
                    class="shadow-sm bg-white rounded"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold">Kabupaten / Kota</label>
                  <v-select
                    v-model="form.kabupaten_kode"
                    :options="options.kabupaten"
                    :reduce="k => k.code"
                    :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                    placeholder="Pilih Kabupaten..."
                    @update:modelValue="onKabupatenChange"
                    :disabled="!form.provinsi_kode"
                    class="shadow-sm bg-white rounded"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold">Kecamatan</label>
                  <v-select
                    v-model="form.kecamatan_kode"
                    :options="options.kecamatan"
                    :reduce="k => k.code"
                    :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                    placeholder="Pilih Kecamatan..."
                    @update:modelValue="onKecamatanChange"
                    :disabled="!form.kabupaten_kode"
                    class="shadow-sm bg-white rounded"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold">Kelurahan</label>
                  <v-select
                    v-model="form.kelurahan_kode"
                    :options="options.kelurahan"
                    :reduce="k => k.code"
                    :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                    placeholder="Pilih Kelurahan..."
                    :disabled="!form.kecamatan_kode"
                    class="shadow-sm bg-white rounded"
                  />
                </div>

                <div class="col-md-4">
                  <label class="form-label small fw-bold">RT</label>
                  <input type="text" class="form-control shadow-sm" v-model="form.rt" placeholder="001">
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold">RW</label>
                  <input type="text" class="form-control shadow-sm" v-model="form.rw" placeholder="002">
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold">Kode Pos</label>
                  <input type="text" class="form-control shadow-sm" v-model="form.kodepos">
                </div>
                <div class="col-12">
                  <label class="form-label small fw-bold">Alamat Detail</label>
                  <textarea class="form-control shadow-sm" v-model="form.alamat" rows="2"></textarea>
                </div>
              </div>

              <div class="modal-footer px-0 pb-0 pt-4 border-0 bg-transparent">
                <button type="button" class="btn btn-light border" @click="closeModal">Batal</button>
                <button type="submit" class="btn btn-success px-4" :disabled="submitting">
                  <span v-if="submitting" class="spinner-border spinner-border-sm me-1"></span>
                  <i v-else class="fas fa-save me-1"></i> Daftarkan ke SatuSehat
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import satuSehatService from '@/services/satuSehatService'
import publicWilayahService from '@/services/publicWilayahService'
import Swal from 'sweetalert2'
import { Modal } from 'bootstrap'

const todayStr = () => new Date().toISOString().slice(0, 10)
const firstDayOfMonthStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

export default {
  name: 'SatuSehatPatientView',
  data() {
    return {
      activeTab: 'babies',
      loading: false,
      submitting: false,
      submittingBaby: false,
      searchingBaby: false,
      isAutoFilling: false,
      isBabyAutoFilling: false,
      syncingRawat: '',
      batchRunning: false,
      batchModal: null,
      batchResult: {
        title: 'Hasil Auto-Sync Batch',
        summary: { processed: 0, created: 0, linked: 0, skipped: 0, failed: 0 },
        details: []
      },

      summary: {
        total_mapped: 0,
        mapped_nik: 0,
        mapped_bayi: 0,
        with_related_person: 0,
        unsynced_total: 0,
        bayi_periode_total: 0,
        bayi_periode_mapped: 0,
        bayi_periode_belum: 0
      },

      // Tab 1: Babies
      babies: [],
      babyFilters: {
        tglAwal: firstDayOfMonthStr(),
        tglAkhir: todayStr(),
        status: '',
        keyword: ''
      },
      babyPagination: { current_page: 1, last_page: 1, total: 0, from: 0, to: 0 },

      // Tab 2: Mapped
      mappedItems: [],
      mappedFilters: {
        tipe_identitas: '',
        keyword: ''
      },
      mappedPagination: { current_page: 1, last_page: 1, total: 0, from: 0, to: 0 },

      // Tab 3: Unsynced
      items: [],
      filters: {
        tglAwal: firstDayOfMonthStr(),
        tglAkhir: todayStr(),
        status_nik: 'valid16',
        keyword: ''
      },
      pagination: { current_page: 1, last_page: 1, total: 0, from: 0, to: 0 },

      modal: null,
      babyModal: null,

      // Baby Modal Form
      babySearchDone: false,
      babySearchResults: [],
      rawBaby: null,
      babyForm: {
        no_rkm_medis: '',
        last_no_rawat: '',
        nik_ibu: '',
        nm_pasien: '',
        jk: 'L',
        tgl_lahir: '',
        tmp_lahir: '',
        multiple_birth: 0,
        nama_ibu: '',
        tgl_lahir_ibu: '',
        no_tlp: '',
        email: '',
        alamat: '',
        provinsi_kode: '',
        kabupaten_kode: '',
        kecamatan_kode: '',
        kelurahan_kode: '',
        rt: '000',
        rw: '000',
        kodepos: '',
        send_related_person: true
      },
      babyOptions: {
        kabupaten: [],
        kecamatan: [],
        kelurahan: []
      },

      // Adult Registration Form
      form: {
        no_rkm_medis: '',
        no_ktp: '',
        nm_pasien: '',
        no_kk: '',
        passport: '',
        jk: 'L',
        tgl_lahir: '',
        tmp_lahir: '',
        stts_nikah: 'BELUM MENIKAH',
        no_tlp: '',
        email: '',
        alamat: '',
        provinsi_kode: '',
        kabupaten_kode: '',
        kecamatan_kode: '',
        kelurahan_kode: '',
        rt: '000',
        rw: '000',
        kodepos: ''
      },
      options: {
        provinsi: [],
        kabupaten: [],
        kecamatan: [],
        kelurahan: []
      },
      rawPatient: null
    }
  },
  watch: {
    'form.no_ktp'(newVal) {
      if (newVal && newVal.replace(/\D/g, '').length === 16 && !this.isAutoFilling) {
        this.autoFillFromNIK(newVal.replace(/\D/g, ''))
      }
    },
    'babyForm.nik_ibu'(newVal) {
      const clean = (newVal || '').replace(/\D/g, '')
      if (clean.length === 16 && !this.isBabyAutoFilling) {
        this.autoFillBabyFromMotherNIK(clean)
      }
    }
  },
  mounted() {
    this.modal = new Modal(document.getElementById('registerPatientModal'))
    this.babyModal = new Modal(document.getElementById('registerBabyModal'))
    this.batchModal = new Modal(document.getElementById('batchResultModal'))
    this.loadProvinces()

    const qTab = this.$route?.query?.tab
    const qKey = this.$route?.query?.keyword
    if (qTab && ['babies', 'mapped', 'unsynced'].includes(qTab)) {
      this.activeTab = qTab
    }
    if (qKey) {
      if (this.activeTab === 'babies') this.babyFilters.keyword = String(qKey)
      else if (this.activeTab === 'mapped') this.mappedFilters.keyword = String(qKey)
      else {
        this.filters.keyword = String(qKey)
        this.filters.tglAwal = ''
        this.filters.tglAkhir = ''
        this.filters.status_nik = ''
      }
    }

    this.refreshAll()
  },
  methods: {
    getPageNumbers(pg) {
      const pages = []
      let start = Math.max(1, pg.current_page - 2)
      const end = Math.min(pg.last_page, start + 4)
      if (end - start < 4) start = Math.max(1, end - 4)
      for (let i = start; i <= end; i++) pages.push(i)
      return pages
    },
    formatDateTime(val) {
      if (!val) return '-'
      return String(val).replace('T', ' ').slice(0, 16)
    },
    copyText(text) {
      if (!text) return
      navigator.clipboard?.writeText(text)
      Swal.fire({
        icon: 'success',
        title: `Disalin: ${text}`,
        timer: 1200,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
      })
    },
    async refreshAll() {
      await this.fetchSummary()
      if (this.activeTab === 'babies') await this.fetchBabies()
      else if (this.activeTab === 'mapped') await this.fetchMapped()
      else await this.fetchUnsynced()
    },
    switchTab(tab) {
      this.activeTab = tab
      if (tab === 'babies') this.fetchBabies()
      else if (tab === 'mapped') this.fetchMapped()
      else this.fetchUnsynced()
    },
    onBabyDateChange() {
      this.fetchSummary()
      this.fetchBabies(true)
    },
    async fetchSummary() {
      try {
        const res = await satuSehatService.getPatientSummary({
          tglAwal: this.babyFilters.tglAwal,
          tglAkhir: this.babyFilters.tglAkhir
        })
        if (res.data?.success && res.data.data) {
          this.summary = res.data.data
        }
      } catch (err) {
        console.error('Summary error:', err)
      }
    },
    async fetchBabies(resetPage = false) {
      if (resetPage) this.babyPagination.current_page = 1
      this.loading = true
      try {
        const res = await satuSehatService.getNewbornPatients({
          tglAwal: this.babyFilters.tglAwal,
          tglAkhir: this.babyFilters.tglAkhir,
          status: this.babyFilters.status,
          keyword: this.babyFilters.keyword,
          page: this.babyPagination.current_page
        })
        if (res.data?.data) {
          const d = res.data.data
          this.babies = d.data || []
          this.babyPagination = {
            current_page: d.current_page,
            last_page: d.last_page,
            total: d.total,
            from: d.from,
            to: d.to
          }
        }
      } catch (err) {
        console.error('Babies error:', err)
      } finally {
        this.loading = false
      }
    },
    changeBabyPage(p) {
      if (p >= 1 && p <= this.babyPagination.last_page && p !== this.babyPagination.current_page) {
        this.babyPagination.current_page = p
        this.fetchBabies()
      }
    },
    async fetchMapped(resetPage = false) {
      if (resetPage) this.mappedPagination.current_page = 1
      this.loading = true
      try {
        const res = await satuSehatService.getMappedPatients({
          tipe_identitas: this.mappedFilters.tipe_identitas,
          keyword: this.mappedFilters.keyword,
          page: this.mappedPagination.current_page
        })
        if (res.data?.data) {
          const d = res.data.data
          this.mappedItems = d.data || []
          this.mappedPagination = {
            current_page: d.current_page,
            last_page: d.last_page,
            total: d.total,
            from: d.from,
            to: d.to
          }
        }
      } catch (err) {
        console.error('Mapped error:', err)
      } finally {
        this.loading = false
      }
    },
    changeMappedPage(p) {
      if (p >= 1 && p <= this.mappedPagination.last_page && p !== this.mappedPagination.current_page) {
        this.mappedPagination.current_page = p
        this.fetchMapped()
      }
    },
    async fetchUnsynced(resetPage = false) {
      if (resetPage) this.pagination.current_page = 1
      this.loading = true
      try {
        const res = await satuSehatService.getUnsyncedPatients({
          tglAwal: this.filters.tglAwal || undefined,
          tglAkhir: this.filters.tglAkhir || undefined,
          status_nik: this.filters.status_nik || undefined,
          keyword: this.filters.keyword,
          page: this.pagination.current_page
        })
        if (res.data?.data) {
          const d = res.data.data
          this.items = d.data || []
          this.pagination = {
            current_page: d.current_page,
            last_page: d.last_page,
            total: d.total,
            from: d.from,
            to: d.to
          }
        }
      } catch (err) {
        console.error('Unsynced error:', err)
      } finally {
        this.loading = false
      }
    },
    changePage(p) {
      if (p >= 1 && p <= this.pagination.last_page && p !== this.pagination.current_page) {
        this.pagination.current_page = p
        this.fetchUnsynced()
      }
    },

    closeBatchModal() {
      this.batchModal.hide()
    },
    async runBatchSyncBabies() {
      const confirm = await Swal.fire({
        icon: 'question',
        title: 'Jalankan Auto-Sync Batch Bayi?',
        html: `Sistem akan memproses maksimal <strong>25 bayi</strong> (periode ${this.babyFilters.tglAwal} s/d ${this.babyFilters.tglAkhir}) yang belum punya IHS.<br><small class="text-muted">Aturan aman: wajib punya NIK Ibu (ranap_gabung), otomatis skip bayi kembar &amp; kelurahan yang tidak cocok persis.</small>`,
        showCancelButton: true,
        confirmButtonText: 'Ya, Jalankan Batch',
        cancelButtonText: 'Batal'
      })
      if (!confirm.isConfirmed) return

      this.batchRunning = true
      try {
        const res = await satuSehatService.batchSyncBabies({
          tglAwal: this.babyFilters.tglAwal,
          tglAkhir: this.babyFilters.tglAkhir,
          limit: 25
        })
        if (res.data?.success) {
          this.batchResult = {
            title: 'Hasil Auto-Sync Batch Pasien Bayi (NIK Ibu + RelatedPerson)',
            summary: res.data.data?.summary || { processed: 0, created: 0, linked: 0, skipped: 0, failed: 0 },
            details: res.data.data?.details || []
          }
          await this.refreshAll()
          this.batchModal.show()
        } else {
          Swal.fire('Gagal', res.data?.message || 'Batch gagal dijalankan', 'error')
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.batchRunning = false
      }
    },
    async runBatchSyncNonBabies() {
      const periodeLabel = this.filters.tglAwal && this.filters.tglAkhir
        ? `periode <strong>${this.filters.tglAwal} s/d ${this.filters.tglAkhir}</strong>`
        : 'semua periode'
      const confirm = await Swal.fire({
        icon: 'question',
        title: 'Jalankan Auto-Sync Batch Pasien NIK?',
        html: `Sistem akan memproses maksimal <strong>25 pasien</strong> (${periodeLabel}) yang memiliki <strong>NIK 16 digit valid</strong>.<br><small class="text-muted">Pasien dengan NIK kosong/tidak valid otomatis diabaikan. Sistem cek IHS eksisting dulu sebelum membuat baru (wajib kelurahan cocok persis).</small>`,
        showCancelButton: true,
        confirmButtonText: 'Ya, Jalankan Batch',
        cancelButtonText: 'Batal'
      })
      if (!confirm.isConfirmed) return

      this.batchRunning = true
      try {
        const res = await satuSehatService.batchSyncNonBabies({
          tglAwal: this.filters.tglAwal || undefined,
          tglAkhir: this.filters.tglAkhir || undefined,
          keyword: this.filters.keyword || undefined,
          limit: 25
        })
        if (res.data?.success) {
          this.batchResult = {
            title: 'Hasil Auto-Sync Batch Pasien Non-Bayi (NIK)',
            summary: res.data.data?.summary || { processed: 0, created: 0, linked: 0, skipped: 0, failed: 0 },
            details: res.data.data?.details || []
          }
          await this.refreshAll()
          this.batchModal.show()
        } else {
          Swal.fire('Gagal', res.data?.message || 'Batch gagal dijalankan', 'error')
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.batchRunning = false
      }
    },

    // ==================== BABY MODAL ACTIONS ====================
    openBabyModal(item) {
      this.rawBaby = item
      this.babySearchDone = false
      this.babySearchResults = []
      const alamat = item.alamat_ibu_simrs || item.alamat || ''
      const { rt, rw } = this.extractRTRW(alamat)
      const nikIbuDetected = (item.nik_ibu_simrs || item.nik_referensi || '').replace(/\D/g, '')

      this.babyForm = {
        no_rkm_medis: item.no_rkm_medis,
        last_no_rawat: item.last_no_rawat || '',
        nik_ibu: nikIbuDetected.length === 16 ? nikIbuDetected : '',
        nm_pasien: (item.nm_pasien || '').trim(),
        jk: item.jk || 'L',
        tgl_lahir: item.tgl_lahir || '',
        tmp_lahir: item.tmp_lahir || '',
        multiple_birth: Number(item.multiple_birth || 0),
        nama_ibu: item.nama_ibu_simrs || item.nm_ibu || '',
        tgl_lahir_ibu: item.tgl_lahir_ibu_simrs || '',
        no_tlp: item.tlp_ibu_simrs || item.no_tlp || '',
        email: '',
        alamat,
        provinsi_kode: '',
        kabupaten_kode: '',
        kecamatan_kode: '',
        kelurahan_kode: '',
        rt: rt || '000',
        rw: rw || '000',
        kodepos: '',
        send_related_person: true
      }
      this.babyOptions = { kabupaten: [], kecamatan: [], kelurahan: [] }
      this.babyModal.show()

      if (this.babyForm.nik_ibu.length === 16) {
        this.autoFillBabyFromMotherNIK(this.babyForm.nik_ibu)
      }
    },
    closeBabyModal() {
      this.babyModal.hide()
    },
    async searchBabyOnSatuSehat() {
      const cleanNik = (this.babyForm.nik_ibu || '').replace(/\D/g, '')
      if (cleanNik.length !== 16) {
        Swal.fire('Perhatian', 'NIK Ibu harus 16 digit angka.', 'warning')
        return
      }
      this.searchingBaby = true
      this.babySearchDone = false
      try {
        const res = await satuSehatService.searchBabyByMotherNik({
          nik_ibu: cleanNik,
          tgl_lahir: this.babyForm.tgl_lahir || undefined
        })
        this.babySearchResults = res.data?.data || []
        this.babySearchDone = true
      } catch (err) {
        const msg = err.response?.data?.message || err.message
        Swal.fire('Gagal', msg, 'error')
      } finally {
        this.searchingBaby = false
      }
    },
    async linkExistingBabyIhs(resItem) {
      this.submittingBaby = true
      try {
        const res = await satuSehatService.registerBabyPatient({
          ...this.babyForm,
          nik_ibu: (this.babyForm.nik_ibu || '').replace(/\D/g, ''),
          multiple_birth: Number(resItem.multipleBirthInteger || this.babyForm.multiple_birth || 0),
          existing_ihs_number: resItem.ihs_number
        })
        if (res.data?.success) {
          this.closeBabyModal()
          await this.refreshAll()
          this.promptEncounterSyncAfterIhs(res.data.message, this.babyForm.last_no_rawat)
        } else {
          Swal.fire('Gagal', res.data?.message || 'Gagal menautkan IHS bayi', 'error')
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.submittingBaby = false
      }
    },
    async submitBabyRegistration() {
      const cleanNik = (this.babyForm.nik_ibu || '').replace(/\D/g, '')
      if (cleanNik.length !== 16) {
        Swal.fire('Perhatian', 'NIK Ibu harus 16 digit angka.', 'warning')
        return
      }
      if (!this.babyForm.provinsi_kode || !this.babyForm.kabupaten_kode || !this.babyForm.kecamatan_kode || !this.babyForm.kelurahan_kode) {
        Swal.fire('Perhatian', 'Provinsi, Kabupaten/Kota, Kecamatan, dan Kelurahan wajib dipilih.', 'warning')
        return
      }
      this.submittingBaby = true
      try {
        const prov = this.options.provinsi.find(p => p.code === this.babyForm.provinsi_kode)
        const kab = this.babyOptions.kabupaten.find(k => k.code === this.babyForm.kabupaten_kode)
        const kec = this.babyOptions.kecamatan.find(k => k.code === this.babyForm.kecamatan_kode)
        const kel = this.babyOptions.kelurahan.find(k => k.code === this.babyForm.kelurahan_kode)

        let cleanAddress = this.babyForm.alamat || ''
        cleanAddress = cleanAddress.replace(/[\s,]+(RT|RW)?\s*\d{1,3}[/\s-]*(RW)?\s*\d{1,3}.*$/i, '').trim()

        const payload = {
          ...this.babyForm,
          nik_ibu: cleanNik,
          alamat: cleanAddress || this.babyForm.alamat,
          provinsi_kode: String(this.babyForm.provinsi_kode || '').replace(/\./g, ''),
          kabupaten_kode: String(this.babyForm.kabupaten_kode || '').replace(/\./g, ''),
          kecamatan_kode: String(this.babyForm.kecamatan_kode || '').replace(/\./g, ''),
          kelurahan_kode: String(this.babyForm.kelurahan_kode || '').replace(/\./g, ''),
          provinsi_nama: prov ? prov.name : '',
          kabupaten_nama: kab ? kab.name : '',
          kecamatan_nama: kec ? kec.name : '',
          kelurahan_nama: kel ? kel.name : ''
        }

        const res = await satuSehatService.registerBabyPatient(payload)
        if (res.data?.success) {
          this.closeBabyModal()
          await this.refreshAll()
          this.promptEncounterSyncAfterIhs(res.data.message, this.babyForm.last_no_rawat)
        } else {
          Swal.fire('Gagal', res.data?.message || 'Gagal generate IHS bayi', 'error')
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.submittingBaby = false
      }
    },
    async promptEncounterSyncAfterIhs(message, noRawat) {
      if (!noRawat) {
        Swal.fire('Berhasil', message, 'success')
        return
      }
      const confirm = await Swal.fire({
        icon: 'success',
        title: 'IHS Bayi Tersimpan!',
        text: `${message} Ingin langsung sinkronisasi Encounter (${noRawat}) sekarang?`,
        showCancelButton: true,
        confirmButtonText: 'Ya, Sync Encounter',
        cancelButtonText: 'Nanti Saja'
      })
      if (confirm.isConfirmed) {
        await this.syncEncounterNow(noRawat)
      }
    },
    async syncEncounterNow(noRawat) {
      this.syncingRawat = noRawat
      try {
        const res = await satuSehatService.syncEncounter({ noRawat })
        if (res.data?.success) {
          Swal.fire('Berhasil', res.data.message || 'Encounter berhasil disinkronisasi.', 'success')
        } else {
          Swal.fire('Info', res.data?.message || 'Sebagian tahap Encounter belum selesai.', 'warning')
        }
        await this.refreshAll()
      } catch (err) {
        Swal.fire('Gagal Sync', err.response?.data?.message || err.message, 'error')
      } finally {
        this.syncingRawat = ''
      }
    },
    async confirmDeleteMapping(item) {
      const confirm = await Swal.fire({
        icon: 'warning',
        title: 'Hapus Mapping Lokal?',
        text: `Mapping IHS ${item.ihs_number} untuk RM ${item.no_rkm_medis} (${item.nm_pasien || '-'}) akan dihapus dari database lokal.`,
        showCancelButton: true,
        confirmButtonColor: '#dc2626',
        confirmButtonText: 'Ya, Hapus',
        cancelButtonText: 'Batal'
      })
      if (!confirm.isConfirmed) return

      try {
        const res = await satuSehatService.deletePatientMapping(item.no_rkm_medis)
        if (res.data?.success) {
          Swal.fire('Terhapus', res.data.message, 'success')
          await this.refreshAll()
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      }
    },

    // ==================== WILAYAH AUTO-FILL (BABY) ====================
    async autoFillBabyFromMotherNIK(nik) {
      this.isBabyAutoFilling = true
      try {
        const provId = nik.substring(0, 2)
        const regencyCode = provId + '.' + nik.substring(2, 4)
        const districtCode = regencyCode + '.' + nik.substring(4, 6)

        this.babyForm.provinsi_kode = provId
        await this.onBabyProvinsiChange(provId)

        this.babyForm.kabupaten_kode = regencyCode
        const regency = this.babyOptions.kabupaten.find(k => k.code === regencyCode)
        if (regency && !this.babyForm.tmp_lahir) {
          this.babyForm.tmp_lahir = regency.name.replace(/^(KABUPATEN|KOTA)\s+/i, '')
        }
        await this.onBabyKabupatenChange(regencyCode)

        this.babyForm.kecamatan_kode = districtCode
        await this.onBabyKecamatanChange(districtCode)

        if (this.rawBaby && this.rawBaby.nm_kel) {
          const searchName = this.rawBaby.nm_kel.trim().toUpperCase()
          const match = this.babyOptions.kelurahan.find(v => {
            const apiName = v.name.trim().toUpperCase()
            return apiName === searchName || apiName.includes(searchName) || searchName.includes(apiName)
          })
          if (match) this.babyForm.kelurahan_kode = match.code
        }
      } catch (err) {
        console.error('Baby AutoFill Error:', err)
      } finally {
        this.isBabyAutoFilling = false
      }
    },
    async onBabyProvinsiChange(val) {
      this.babyForm.kabupaten_kode = ''
      this.babyForm.kecamatan_kode = ''
      this.babyForm.kelurahan_kode = ''
      this.babyOptions.kabupaten = []
      if (val) this.babyOptions.kabupaten = await publicWilayahService.getRegencies(val)
    },
    async onBabyKabupatenChange(val) {
      this.babyForm.kecamatan_kode = ''
      this.babyForm.kelurahan_kode = ''
      this.babyOptions.kecamatan = []
      if (val) this.babyOptions.kecamatan = await publicWilayahService.getDistricts(val)
    },
    async onBabyKecamatanChange(val) {
      this.babyForm.kelurahan_kode = ''
      this.babyOptions.kelurahan = []
      if (val) this.babyOptions.kelurahan = await publicWilayahService.getVillages(val)
    },

    // ==================== ADULT MODAL (EXISTING) ====================
    openRegisterModal(item) {
      this.rawPatient = item
      const { rt, rw } = this.extractRTRW(item.alamat || '')
      this.form = {
        no_rkm_medis: item.no_rkm_medis,
        no_ktp: item.no_ktp && item.no_ktp !== '-' ? item.no_ktp : '',
        nm_pasien: this.cleanPatientName(item.nm_pasien),
        no_kk: '',
        passport: '',
        jk: item.jk || 'L',
        tgl_lahir: item.tgl_lahir,
        tmp_lahir: item.tmp_lahir || '',
        stts_nikah: item.stts_nikah || 'BELUM MENIKAH',
        no_tlp: item.no_tlp || '',
        email: item.email || '',
        alamat: item.alamat || '',
        provinsi_kode: '',
        kabupaten_kode: '',
        kecamatan_kode: '',
        kelurahan_kode: '',
        rt: rt || '000',
        rw: rw || '000',
        kodepos: ''
      }
      this.modal.show()
    },
    cleanPatientName(name) {
      if (!name) return ''
      return name
        .replace(/[,]?\s*(AN|BY|TN|NY|SDR|SDRY|NN)\.?$/i, '')
        .replace(/[,]?\s*(TN|NY|SDR|NN)\b/gi, '')
        .trim()
    },
    extractRTRW(address) {
      const slashRegex = /(\d{1,3})\/(\d{1,3})/
      const match = (address || '').match(slashRegex)
      if (match) {
        return {
          rt: match[1].padStart(3, '0'),
          rw: match[2].padStart(3, '0')
        }
      }
      return { rt: '000', rw: '000' }
    },
    closeModal() {
      this.modal.hide()
    },
    async loadProvinces() {
      try {
        this.options.provinsi = await publicWilayahService.getProvinces()
      } catch (error) {
        console.error('Fetch Provinces Error:', error)
      }
    },
    async autoFillFromNIK(nik) {
      this.isAutoFilling = true
      try {
        const provId = nik.substring(0, 2)
        const regencyCode = provId + '.' + nik.substring(2, 4)
        const districtCode = regencyCode + '.' + nik.substring(4, 6)

        this.form.provinsi_kode = provId
        await this.onProvinsiChange(provId)

        this.form.kabupaten_kode = regencyCode
        const regency = this.options.kabupaten.find(k => k.code === regencyCode)
        if (regency) {
          this.form.tmp_lahir = regency.name.replace(/^(KABUPATEN|KOTA)\s+/i, '')
        }
        await this.onKabupatenChange(regencyCode)

        this.form.kecamatan_kode = districtCode
        await this.onKecamatanChange(districtCode)

        if (this.rawPatient && this.rawPatient.nm_kel) {
          this.findVillageMatch(this.rawPatient.nm_kel)
        }
      } catch (error) {
        console.error('AutoFill Error:', error)
      } finally {
        this.isAutoFilling = false
      }
    },
    findVillageMatch(localVillageName) {
      const searchName = localVillageName.trim().toUpperCase()
      const match = this.options.kelurahan.find(v => {
        const apiName = v.name.trim().toUpperCase()
        return apiName === searchName || apiName.includes(searchName) || searchName.includes(apiName)
      })
      if (match) this.form.kelurahan_kode = match.code
    },
    async onProvinsiChange(val) {
      this.form.kabupaten_kode = ''
      this.form.kecamatan_kode = ''
      this.form.kelurahan_kode = ''
      this.options.kabupaten = []
      if (val) this.options.kabupaten = await publicWilayahService.getRegencies(val)
    },
    async onKabupatenChange(val) {
      this.form.kecamatan_kode = ''
      this.form.kelurahan_kode = ''
      this.options.kecamatan = []
      if (val) this.options.kecamatan = await publicWilayahService.getDistricts(val)
    },
    async onKecamatanChange(val) {
      this.form.kelurahan_kode = ''
      this.options.kelurahan = []
      if (val) this.options.kelurahan = await publicWilayahService.getVillages(val)
    },
    async submitRegistration() {
      this.submitting = true
      try {
        const prov = this.options.provinsi.find(p => p.code === this.form.provinsi_kode)
        const kab = this.options.kabupaten.find(k => k.code === this.form.kabupaten_kode)
        const kec = this.options.kecamatan.find(k => k.code === this.form.kecamatan_kode)
        const kel = this.options.kelurahan.find(k => k.code === this.form.kelurahan_kode)

        let cleanAddress = this.form.alamat || ''
        cleanAddress = cleanAddress.replace(/[\s,]+(RT|RW)?\s*\d{1,3}[/\s-]*(RW)?\s*\d{1,3}.*$/i, '').trim()

        const cleanPayload = {
          ...this.form,
          alamat: cleanAddress || this.form.alamat,
          provinsi_kode: (this.form.provinsi_kode || '').toString().replace(/\./g, ''),
          kabupaten_kode: (this.form.kabupaten_kode || '').toString().replace(/\./g, ''),
          kecamatan_kode: (this.form.kecamatan_kode || '').toString().replace(/\./g, ''),
          kelurahan_kode: (this.form.kelurahan_kode || '').toString().replace(/\./g, ''),
          provinsi_nama: prov ? prov.name : '',
          kabupaten_nama: kab ? kab.name : '',
          kecamatan_nama: kec ? kec.name : '',
          kelurahan_nama: kel ? kel.name : ''
        }

        const response = await satuSehatService.registerPatient(cleanPayload)
        if (response.data && response.data.success) {
          Swal.fire('Berhasil', 'Pasien berhasil didaftarkan ke SatuSehat', 'success')
          this.closeModal()
          this.refreshAll()
        } else {
          Swal.fire('Gagal', (response.data && response.data.message) || 'Terjadi kesalahan', 'error')
        }
      } catch (error) {
        const msg = error.response ? error.response.data.message : error.message
        Swal.fire('Error', msg, 'error')
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style scoped>
.text-slate-800 { color: #1e293b; }
.text-xs { font-size: 0.75rem; }
.italic { font-style: italic; }

.kpi-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 14px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.kpi-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
  flex-shrink: 0;
}
.kpi-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}
.kpi-label {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #64748b;
  letter-spacing: 0.02em;
}
.kpi-value {
  font-size: 1.4rem;
  font-weight: 700;
  line-height: 1.2;
}
.kpi-sub {
  font-size: 0.72rem;
}

.patient-tabs .nav-link {
  border-radius: 10px;
  font-size: 0.85rem;
  font-weight: 600;
  color: #475569;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  padding: 0.5rem 0.9rem;
}
.patient-tabs .nav-link.active {
  background-color: #2563eb;
  color: #ffffff;
  border-color: #2563eb;
}

.table-custom th {
  background-color: #f8fafc;
  color: #64748b;
  font-weight: 600;
  text-transform: uppercase;
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
}

@media (max-width: 767.98px) {
  .kpi-card {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 12px;
  }
  .kpi-icon {
    width: 34px;
    height: 34px;
    font-size: 0.95rem;
  }
  .kpi-label { font-size: 0.66rem; }
  .kpi-value { font-size: 1.25rem; }
  .kpi-sub { font-size: 0.66rem; }
}
</style>
