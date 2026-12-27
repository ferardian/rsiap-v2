<template>
  <div class="satusehat-composition-view">
    <!-- Header -->
    <div class="page-header d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
      <div>
        <h2 class="page-title mb-1 fw-bold text-slate-800">
          <i class="fas fa-file-medical-alt text-primary me-2"></i>Composition — Resume Medis (SATUSEHAT)
        </h2>
        <p class="text-secondary small mb-0">
          Integrasi FHIR R4 Composition Resume Medis IGD (<code>97663-9</code>), Rawat Jalan (<code>88645-7</code>), &amp; Rawat Inap (<code>34105-7</code>) beserta Condition Anamnesis
        </p>
      </div>
      <div class="d-flex align-items-center gap-2 flex-wrap">
        <button class="btn btn-sm btn-light border shadow-sm" @click="fetchData()" :disabled="loading">
          <i class="fas fa-sync-alt me-1" :class="{ 'fa-spin': loading }"></i> Refresh
        </button>
        <button class="btn btn-sm btn-success shadow-sm fw-semibold" @click="handleSyncBatch" :disabled="syncingBatch || loading">
          <span v-if="syncingBatch" class="spinner-border spinner-border-sm me-1"></span>
          <i v-else class="fas fa-cloud-upload-alt me-1"></i> Sync Pending Batch
        </button>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="row g-2 g-md-3 mb-4">
      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-primary-subtle text-primary"><i class="fas fa-file-medical"></i></div>
          <div class="kpi-info">
            <span class="kpi-label">Total Kunjungan (Enc OK)</span>
            <div class="kpi-value text-slate-800">{{ summary.total }}</div>
            <span class="kpi-sub text-muted">IGD: {{ summary.igd }} • Ralan: {{ summary.ralan }} • Ranap: {{ summary.ranap }}</span>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-success-subtle text-success"><i class="fas fa-check-circle"></i></div>
          <div class="kpi-info">
            <span class="kpi-label">Sudah Tersinkron</span>
            <div class="kpi-value text-success">{{ summary.synced }}</div>
            <span class="kpi-sub text-muted">Composition final terkirim</span>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-warning-subtle text-warning-emphasis"><i class="fas fa-clock"></i></div>
          <div class="kpi-info">
            <span class="kpi-label">Belum Tersinkron</span>
            <div class="kpi-value text-warning-emphasis">{{ summary.pending }}</div>
            <span class="kpi-sub text-muted">Siap kirim ke SATUSEHAT</span>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-info-subtle text-info"><i class="fas fa-percentage"></i></div>
          <div class="kpi-info">
            <span class="kpi-label">Capaian Periode</span>
            <div class="kpi-value text-info">{{ completionPercent }}%</div>
            <span class="kpi-sub text-muted">{{ summary.synced }} dari {{ summary.total }} kunjungan</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="card border-0 shadow-sm mb-3">
      <div class="card-body py-3">
        <div class="row g-2 align-items-end">
          <div class="col-6 col-md-2">
            <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Tanggal Awal</label>
            <input type="date" class="form-control form-control-sm" v-model="filters.tglAwal" @change="fetchData(true)">
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Tanggal Akhir</label>
            <input type="date" class="form-control form-control-sm" v-model="filters.tglAkhir" @change="fetchData(true)">
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Jenis Layanan</label>
            <select class="form-select form-select-sm" v-model="filters.jenis_layanan" @change="fetchData(true)">
              <option value="">Semua Layanan</option>
              <option value="IGD">IGD (97663-9)</option>
              <option value="Ralan">Rawat Jalan (88645-7)</option>
              <option value="Ranap">Rawat Inap (34105-7)</option>
            </select>
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Status Sync</label>
            <select class="form-select form-select-sm" v-model="filters.status" @change="fetchData(true)">
              <option value="">Semua Status</option>
              <option value="synced">Sudah Tersinkron</option>
              <option value="pending">Belum Tersinkron</option>
              <option value="gagal">Gagal / Error</option>
            </select>
          </div>
          <div class="col-8 col-md-3">
            <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">Cari No. Rawat / RM / Pasien / Dokter</label>
            <input
              type="text"
              class="form-control form-control-sm"
              v-model="filters.keyword"
              placeholder="Ketik kata kunci..."
              @keyup.enter="fetchData(true)"
            >
          </div>
          <div class="col-4 col-md-1">
            <button class="btn btn-sm btn-primary w-100" @click="fetchData(true)">
              <i class="fas fa-search"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card border-0 shadow-sm">
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover table-custom align-middle mb-0">
            <thead>
              <tr>
                <th class="ps-3">No. Rawat &amp; Tanggal</th>
                <th>Pasien</th>
                <th>Layanan &amp; Dokter</th>
                <th>Kelengkapan Sub-Resource</th>
                <th>Status Composition</th>
                <th class="text-center pe-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="6" class="text-center py-5">
                  <div class="spinner-border text-primary" role="status"></div>
                  <p class="text-muted mt-2 mb-0 small">Memuat data Composition Resume Medis...</p>
                </td>
              </tr>
              <tr v-else-if="items.length === 0">
                <td colspan="6" class="text-center py-5 text-muted">
                  <i class="fas fa-file-medical-alt fa-2x mb-2 opacity-50 d-block"></i>
                  Tidak ada kunjungan yang sudah memiliki Encounter pada filter ini.
                </td>
              </tr>
              <tr v-for="item in items" :key="item.no_rawat" v-else>
                <td class="ps-3">
                  <div class="fw-bold text-dark font-monospace">{{ item.no_rawat }}</div>
                  <div class="text-xs text-muted">{{ item.tgl_registrasi }} {{ item.jam_reg }}</div>
                </td>
                <td>
                  <div class="fw-bold text-dark text-uppercase">{{ item.nm_pasien }}</div>
                  <div class="text-xs text-muted">RM: <span class="fw-semibold text-primary">{{ item.no_rkm_medis }}</span></div>
                </td>
                <td>
                  <div class="d-flex align-items-center gap-1 flex-wrap mb-1">
                    <span class="badge" :class="jenisBadgeClass(item.jenis_layanan)">{{ item.jenis_layanan }}</span>
                    <span class="badge bg-light text-secondary border font-monospace" style="font-size: 0.68rem;">LOINC {{ item.loinc_code }}</span>
                  </div>
                  <div class="small fw-semibold text-dark">{{ item.nm_poli }}</div>
                  <div class="text-xs text-muted">{{ item.nm_dokter || '-' }}</div>
                </td>
                <td>
                  <div v-if="item.id_composition" class="d-flex flex-wrap gap-1">
                    <span class="badge bg-light text-dark border" style="font-size: 0.68rem;">
                      {{ item.section_count || 0 }} Section • {{ item.entry_count || 0 }} Entry
                    </span>
                    <span v-if="item.id_condition_keluhan" class="badge bg-info-subtle text-info border" style="font-size: 0.66rem;">
                      <i class="fas fa-check me-0.5"></i>Keluhan
                    </span>
                    <span v-if="item.id_condition_riwayat" class="badge bg-info-subtle text-info border" style="font-size: 0.66rem;">
                      <i class="fas fa-check me-0.5"></i>Riwayat
                    </span>
                    <span v-if="item.id_obs_asesmen" class="badge bg-info-subtle text-info border" style="font-size: 0.66rem;">
                      <i class="fas fa-check me-0.5"></i>Asesmen IGD
                    </span>
                  </div>
                  <span v-else class="text-xs text-muted">Klik <code>&lt;/&gt;</code> untuk preview payload</span>
                </td>
                <td>
                  <div v-if="item.id_composition">
                    <span class="badge bg-success-subtle text-success border mb-1">
                      <i class="fas fa-check-circle me-1"></i>Tersinkron
                    </span>
                    <div class="d-flex align-items-center gap-1">
                      <span class="text-xs font-monospace text-muted text-truncate" style="max-width: 170px;" :title="item.id_composition">
                        {{ item.id_composition }}
                      </span>
                      <button class="btn btn-link btn-sm p-0 text-muted" title="Salin ID Composition" @click="copyText(item.id_composition)">
                        <i class="fas fa-copy"></i>
                      </button>
                    </div>
                  </div>
                  <div v-else-if="item.pesan_error">
                    <span class="badge bg-danger mb-1">Gagal</span>
                    <div class="text-xs text-danger" style="max-width: 240px;">{{ item.pesan_error }}</div>
                  </div>
                  <span v-else class="badge bg-warning-subtle text-warning-emphasis border">Belum Sync</span>
                </td>
                <td class="text-center pe-3">
                  <div class="d-inline-flex align-items-center gap-1">
                    <button
                      class="btn btn-sm rounded-pill px-2.5"
                      :class="item.id_composition ? 'btn-outline-primary' : 'btn-success'"
                      :disabled="sendingRawat === item.no_rawat"
                      @click="sendSingle(item)"
                    >
                      <span v-if="sendingRawat === item.no_rawat" class="spinner-border spinner-border-sm me-1"></span>
                      <i v-else class="fas" :class="item.id_composition ? 'fa-sync-alt me-1' : 'fa-paper-plane me-1'"></i>
                      {{ item.id_composition ? 'Perbarui' : 'Kirim' }}
                    </button>
                    <button
                      class="btn btn-sm btn-light border rounded-pill px-2"
                      title="Preview Payload FHIR JSON"
                      :disabled="previewLoading === item.no_rawat"
                      @click="openPreview(item.no_rawat)"
                    >
                      <span v-if="previewLoading === item.no_rawat" class="spinner-border spinner-border-sm"></span>
                      <i v-else class="fas fa-code text-secondary"></i>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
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
              <li class="page-item" v-for="p in displayedPages" :key="p" :class="{ active: p === pagination.current_page }">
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

    <!-- Modal Preview JSON Payload -->
    <div class="modal fade" id="compositionPreviewModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header bg-dark text-white">
            <h5 class="modal-title fw-bold">
              <i class="fas fa-code text-info me-2"></i>Preview FHIR R4 Composition — {{ previewMeta.no_rawat }}
            </h5>
            <button type="button" class="btn-close btn-close-white" @click="closePreview"></button>
          </div>
          <div class="modal-body p-3 bg-light">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <div class="d-flex flex-wrap gap-2 small">
                <span class="badge bg-primary">{{ previewMeta.jenis_layanan }}</span>
                <span class="badge bg-secondary font-monospace">LOINC {{ previewMeta.loinc_code }}</span>
                <span class="badge bg-success">{{ previewMeta.section_count }} Section • {{ previewMeta.entry_count }} Entry</span>
              </div>
              <button class="btn btn-sm btn-outline-secondary" @click="copyText(previewJsonText)">
                <i class="fas fa-copy me-1"></i> Salin JSON
              </button>
            </div>
            <pre class="bg-dark text-light p-3 rounded small mb-0" style="max-height: 65vh; overflow: auto;">{{ previewJsonText }}</pre>
          </div>
          <div class="modal-footer bg-white border-top">
            <button type="button" class="btn btn-sm btn-secondary px-4" @click="closePreview">Tutup</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import satuSehatService from '@/services/satuSehatService'
import Swal from 'sweetalert2'
import { Modal } from 'bootstrap'

const todayStr = () => new Date().toISOString().slice(0, 10)

export default {
  name: 'SatuSehatCompositionResumeView',
  data() {
    return {
      loading: false,
      syncingBatch: false,
      sendingRawat: '',
      previewLoading: '',
      items: [],
      summary: { total: 0, synced: 0, pending: 0, igd: 0, ralan: 0, ranap: 0 },
      filters: {
        tglAwal: todayStr(),
        tglAkhir: todayStr(),
        jenis_layanan: '',
        status: '',
        keyword: ''
      },
      pagination: { current_page: 1, last_page: 1, total: 0, from: 0, to: 0 },
      previewModal: null,
      previewMeta: { no_rawat: '', jenis_layanan: '', loinc_code: '', section_count: 0, entry_count: 0 },
      previewJsonText: ''
    }
  },
  computed: {
    completionPercent() {
      if (!this.summary.total) return 0
      return Math.round((this.summary.synced / this.summary.total) * 100)
    },
    displayedPages() {
      const pages = []
      let start = Math.max(1, this.pagination.current_page - 2)
      const end = Math.min(this.pagination.last_page, start + 4)
      if (end - start < 4) start = Math.max(1, end - 4)
      for (let i = start; i <= end; i++) pages.push(i)
      return pages
    }
  },
  mounted() {
    this.previewModal = new Modal(document.getElementById('compositionPreviewModal'))
    this.fetchData()
  },
  methods: {
    jenisBadgeClass(jenis) {
      if (jenis === 'IGD') return 'bg-danger-subtle text-danger border'
      if (jenis === 'Ranap') return 'bg-purple-subtle text-purple border'
      return 'bg-primary-subtle text-primary border'
    },
    copyText(text) {
      if (!text) return
      navigator.clipboard?.writeText(text)
      Swal.fire({ icon: 'success', title: 'Berhasil disalin', timer: 1200, showConfirmButton: false, toast: true, position: 'top-end' })
    },
    async fetchData(resetPage = false) {
      if (resetPage) this.pagination.current_page = 1
      this.loading = true
      try {
        const res = await satuSehatService.getCompositionResume({
          tglAwal: this.filters.tglAwal,
          tglAkhir: this.filters.tglAkhir,
          jenis_layanan: this.filters.jenis_layanan || undefined,
          status: this.filters.status || undefined,
          keyword: this.filters.keyword || undefined,
          page: this.pagination.current_page
        })
        if (res.data?.success) {
          this.summary = res.data.summary || this.summary
          const d = res.data.data
          this.items = d?.data || []
          this.pagination = {
            current_page: d?.current_page || 1,
            last_page: d?.last_page || 1,
            total: d?.total || 0,
            from: d?.from || 0,
            to: d?.to || 0
          }
        }
      } catch (err) {
        console.error('Composition Resume fetch error:', err)
      } finally {
        this.loading = false
      }
    },
    changePage(p) {
      if (p >= 1 && p <= this.pagination.last_page && p !== this.pagination.current_page) {
        this.pagination.current_page = p
        this.fetchData()
      }
    },
    async sendSingle(item) {
      const isUpdate = !!item.id_composition
      this.sendingRawat = item.no_rawat
      try {
        const res = await satuSehatService.sendCompositionResume({
          no_rawat: item.no_rawat,
          force_update: isUpdate
        })
        if (res.data?.success) {
          Swal.fire({
            icon: 'success',
            title: isUpdate ? 'Composition Diperbarui' : 'Composition Terkirim',
            text: `${res.data.message} (ID: ${res.data.id_composition})`,
            timer: 3000
          })
          await this.fetchData()
        } else {
          Swal.fire('Gagal', res.data?.message || 'Gagal mengirim Composition', 'error')
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.sendingRawat = ''
      }
    },
    async handleSyncBatch() {
      const confirm = await Swal.fire({
        icon: 'question',
        title: 'Sync Batch Composition Resume Medis?',
        html: `Mengirim semua Composition yang belum tersinkron pada periode <strong>${this.filters.tglAwal} s/d ${this.filters.tglAkhir}</strong>${this.filters.jenis_layanan ? ` (${this.filters.jenis_layanan})` : ''}.`,
        showCancelButton: true,
        confirmButtonText: 'Ya, Sync Sekarang',
        cancelButtonText: 'Batal'
      })
      if (!confirm.isConfirmed) return

      this.syncingBatch = true
      try {
        const res = await satuSehatService.syncBatchCompositionResume({
          tglAwal: this.filters.tglAwal,
          tglAkhir: this.filters.tglAkhir,
          jenis_layanan: this.filters.jenis_layanan || undefined
        })
        if (res.data?.success) {
          Swal.fire('Selesai', res.data.message, 'success')
          await this.fetchData()
        } else {
          Swal.fire('Gagal', res.data?.message || 'Gagal batch sync', 'error')
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.syncingBatch = false
      }
    },
    async openPreview(noRawat) {
      this.previewLoading = noRawat
      try {
        const res = await satuSehatService.previewCompositionResume(noRawat)
        if (res.data?.success) {
          this.previewMeta = {
            no_rawat: noRawat,
            jenis_layanan: res.data.jenis_layanan,
            loinc_code: res.data.loinc_code,
            section_count: res.data.section_count,
            entry_count: res.data.entry_count
          }
          this.previewJsonText = JSON.stringify(res.data.payload, null, 2)
          this.previewModal.show()
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.previewLoading = ''
      }
    },
    closePreview() {
      this.previewModal.hide()
    }
  }
}
</script>

<style scoped>
.text-slate-800 { color: #1e293b; }
.text-xs { font-size: 0.75rem; }
.bg-purple-subtle { background-color: #f3e8ff; }
.text-purple { color: #7e22ce; }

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
.kpi-sub { font-size: 0.72rem; }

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
  .kpi-icon { width: 34px; height: 34px; font-size: 0.95rem; }
  .kpi-label { font-size: 0.66rem; }
  .kpi-value { font-size: 1.25rem; }
  .kpi-sub { font-size: 0.66rem; }
}
</style>
