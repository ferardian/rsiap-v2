<template>
  <div class="ss-billing-page">
    <!-- Header -->
    <div class="page-header-card">
      <div class="header-left">
        <div class="header-icon">
          <i class="fas fa-receipt"></i>
        </div>
        <div>
          <h2 class="page-title">Billing Klaim — Account, ChargeItem &amp; Invoice</h2>
          <p class="page-subtitle">
            Pipeline penagihan klaim SATUSEHAT: <code>POST /Account</code> &rarr; <code>PATCH /Encounter</code> &rarr;
            <code>POST /ChargeItem</code> (KPTL v2.0 &amp; KFA) &rarr; <code>POST /Invoice</code>
          </p>
        </div>
      </div>
      <div class="header-actions">
        <router-link to="/satusehat/mapping-kptl" class="btn btn-outline-primary btn-sm">
          <i class="fas fa-tags me-1"></i> Mapping KPTL
        </router-link>
        <button class="btn btn-outline-secondary btn-sm" @click="fetchData" :disabled="loading">
          <i class="fas fa-sync-alt" :class="{ 'fa-spin': loading }"></i> Refresh
        </button>
        <button class="btn btn-success btn-sm" @click="handleSyncBatch" :disabled="syncingBatch">
          <i class="fas fa-cloud-upload-alt" :class="{ 'fa-spin': syncingBatch }"></i>
          {{ syncingBatch ? 'Menyinkronkan...' : 'Sync Batch Nota' }}
        </button>
      </div>
    </div>

    <!-- KPI Grid -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Total Nota Closing (Enc OK)</div>
        <div class="kpi-value text-dark">{{ summary.total_nota }}</div>
      </div>
      <div class="kpi-card kpi-blue">
        <div class="kpi-label">Account Terbentuk</div>
        <div class="kpi-value">{{ summary.account_synced }}</div>
      </div>
      <div class="kpi-card kpi-green">
        <div class="kpi-label">Invoice Lengkap (Selesai)</div>
        <div class="kpi-value">{{ summary.invoice_synced }}</div>
      </div>
      <div class="kpi-card kpi-amber">
        <div class="kpi-label">Belum Selesai / Pending</div>
        <div class="kpi-value">{{ summary.pending }}</div>
      </div>
      <div class="kpi-card kpi-teal">
        <div class="kpi-label">Total Nominal Tersinkron</div>
        <div class="kpi-value kpi-money">{{ formatRupiah(summary.nominal_synced) }}</div>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="filter-card">
      <div class="filter-grid">
        <div class="filter-item">
          <label>Tgl Nota Awal</label>
          <input type="date" v-model="filters.tglAwal" class="form-control form-control-sm" @change="resetAndFetch" />
        </div>
        <div class="filter-item">
          <label>Tgl Nota Akhir</label>
          <input type="date" v-model="filters.tglAkhir" class="form-control form-control-sm" @change="resetAndFetch" />
        </div>
        <div class="filter-item">
          <label>Jenis Layanan</label>
          <select v-model="filters.jenis_layanan" class="form-select form-select-sm" @change="resetAndFetch">
            <option value="">Semua Layanan</option>
            <option value="IGD">IGD</option>
            <option value="Ralan">Rawat Jalan</option>
            <option value="Ranap">Rawat Inap</option>
          </select>
        </div>
        <div class="filter-item">
          <label>Status Pipeline</label>
          <select v-model="filters.status" class="form-select form-select-sm" @change="resetAndFetch">
            <option value="">Semua Status</option>
            <option value="synced">Lengkap (Invoice OK)</option>
            <option value="partial">Parsial (Baru Account)</option>
            <option value="pending">Belum Sync</option>
            <option value="gagal">Gagal / Error</option>
          </select>
        </div>
        <div class="filter-item">
          <label>Cari Nota / Pasien / SEP</label>
          <div class="input-group input-group-sm">
            <input
              type="text"
              v-model="filters.keyword"
              class="form-control"
              placeholder="No. Nota, Rawat, SEP, Nama..."
              @keyup.enter="resetAndFetch"
            />
            <button class="btn btn-primary" @click="resetAndFetch">
              <i class="fas fa-search"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="table-card">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th style="width: 180px;">No. Nota &amp; Rawat</th>
              <th>Pasien &amp; SEP</th>
              <th style="width: 165px;" class="text-end">Nominal Nota RS</th>
              <th>Status Pipeline Billing (3 Tahap)</th>
              <th style="width: 175px;" class="text-end">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="5" class="text-center py-5 text-muted">
                <i class="fas fa-spinner fa-spin me-2"></i> Memuat daftar nota billing...
              </td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="5" class="text-center py-5 text-muted">
                Tidak ada nota kasir dengan Encounter tersinkron pada periode ini.
              </td>
            </tr>
            <tr v-for="row in rows" :key="row.no_rawat">
              <td>
                <div class="fw-bold text-dark small">{{ row.no_nota }}</div>
                <div class="text-primary extra-small fw-semibold">{{ row.no_rawat }}</div>
                <div class="d-flex align-items-center gap-1 mt-1">
                  <span class="badge" :class="jenisBadgeClass(row.jenis_layanan)">{{ row.jenis_layanan }}</span>
                  <span class="text-muted extra-small">{{ row.tgl_nota }}</span>
                </div>
              </td>
              <td>
                <div class="fw-semibold">{{ row.nm_pasien }}</div>
                <div class="text-muted extra-small">
                  RM: {{ row.no_rkm_medis }} &bull; {{ row.nm_poli }}
                </div>
                <div v-if="row.no_sep" class="extra-small mt-1">
                  <span class="badge bg-info-subtle text-info-emphasis border border-info-subtle">
                    SEP: {{ row.no_sep }}
                  </span>
                </div>
                <div v-if="row.pesan_error" class="text-danger extra-small mt-1">
                  <i class="fas fa-exclamation-circle me-1"></i>{{ row.pesan_error }}
                </div>
              </td>
              <td class="text-end">
                <div class="fw-bold text-dark small">{{ formatRupiah(row.live_total_nota || row.total_nota_rs) }}</div>
                <div v-if="row.total_synced > 0" class="extra-small text-success">
                  Synced: {{ formatRupiah(row.total_synced) }}
                </div>
              </td>
              <td>
                <div class="pipeline-pills">
                  <span class="step-pill" :class="row.id_account ? 'pill-ok' : 'pill-wait'" :title="row.id_account || 'Account belum dibuat'">
                    <i class="fas" :class="row.id_account ? 'fa-check-circle' : 'fa-circle'"></i>
                    1. Account
                    <i v-if="row.encounter_patched" class="fas fa-link ms-1" title="Encounter /account sudah di-PATCH"></i>
                  </span>
                  <span class="step-pill" :class="row.item_synced > 0 ? 'pill-ok' : 'pill-wait'">
                    <i class="fas" :class="row.item_synced > 0 ? 'fa-check-circle' : 'fa-circle'"></i>
                    2. ChargeItem {{ row.item_total ? `(${row.item_synced}/${row.item_total})` : '' }}
                  </span>
                  <span class="step-pill" :class="row.id_invoice ? 'pill-ok' : 'pill-wait'" :title="row.id_invoice || 'Invoice belum terbit'">
                    <i class="fas" :class="row.id_invoice ? 'fa-check-circle' : 'fa-circle'"></i>
                    3. Invoice
                  </span>
                </div>
                <div v-if="row.item_unmapped > 0" class="extra-small text-warning-emphasis mt-1">
                  <i class="fas fa-info-circle me-1"></i>{{ row.item_unmapped }} item terkirim fallback text (belum map KPTL/KFA)
                </div>
              </td>
              <td class="text-end">
                <div class="d-inline-flex gap-1">
                  <button class="btn btn-outline-primary btn-xs" @click="openPreview(row)" title="Rincian Item & Payload JSON">
                    <i class="fas fa-list-ul me-1"></i>Rincian
                  </button>
                  <button
                    class="btn btn-xs"
                    :class="row.id_invoice ? 'btn-outline-success' : 'btn-success'"
                    @click="sendRow(row, !!row.id_invoice)"
                    :disabled="sendingMap[row.no_rawat]"
                  >
                    <i class="fas" :class="sendingMap[row.no_rawat] ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
                    {{ row.id_invoice ? 'Update' : 'Kirim' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="pagination.last_page > 1" class="pagination-bar">
        <div class="text-muted small">
          Halaman {{ pagination.current_page }} dari {{ pagination.last_page }} (Total {{ pagination.total }} nota)
        </div>
        <div class="d-flex gap-1">
          <button class="btn btn-outline-secondary btn-xs" :disabled="pagination.current_page <= 1" @click="changePage(pagination.current_page - 1)">
            &laquo; Prev
          </button>
          <button class="btn btn-outline-secondary btn-xs" :disabled="pagination.current_page >= pagination.last_page" @click="changePage(pagination.current_page + 1)">
            Next &raquo;
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL RINCIAN BILLING & PAYLOAD FHIR -->
    <div v-if="modal.show" class="modal-backdrop-custom" @click.self="modal.show = false">
      <div class="modal-dialog-custom">
        <div class="modal-header-custom">
          <div>
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-file-invoice-dollar text-primary me-2"></i>
              Rincian Billing Klaim — {{ modal.noRawat }}
            </h5>
            <div class="small text-muted mt-1" v-if="modal.data?.context">
              Nota: <strong>{{ modal.data.context.no_nota }}</strong> &bull;
              {{ modal.data.context.nm_pasien }} (RM: {{ modal.data.context.no_rkm_medis }}) &bull;
              Encounter: <code>{{ modal.data.context.id_encounter }}</code>
            </div>
          </div>
          <button class="btn-close-custom" @click="modal.show = false">&times;</button>
        </div>

        <div class="modal-tabs" v-if="modal.data">
          <button class="mtab-btn" :class="{ active: modal.tab === 'items' }" @click="modal.tab = 'items'">
            <i class="fas fa-table me-1"></i> Rincian Komponen Biaya ({{ modal.data.items?.length || 0 }})
          </button>
          <button class="mtab-btn" :class="{ active: modal.tab === 'json' }" @click="modal.tab = 'json'">
            <i class="fas fa-code me-1"></i> Payload JSON FHIR (Account, Patch, ChargeItem &amp; Invoice)
          </button>
        </div>

        <div class="modal-body-custom">
          <div v-if="modal.loading" class="text-center py-5 text-muted">
            <i class="fas fa-spinner fa-spin me-2"></i> Mengumpulkan rincian nota &amp; pemetaan KPTL/KFA...
          </div>

          <!-- TAB 1: RINCIAN ITEM TAGIHAN -->
          <template v-else-if="modal.data && modal.tab === 'items'">
            <div class="recon-banner mb-3">
              <div>
                <div class="extra-small text-muted text-uppercase fw-bold">Total Nota Kasir SIMRS</div>
                <div class="fs-6 fw-bold text-dark">{{ formatRupiah(modal.data.summary.total_nota_rs) }}</div>
              </div>
              <div>
                <div class="extra-small text-muted text-uppercase fw-bold">Total ChargeItem &amp; Invoice</div>
                <div class="fs-6 fw-bold text-primary">{{ formatRupiah(modal.data.summary.total_items) }}</div>
              </div>
              <div>
                <div class="extra-small text-muted text-uppercase fw-bold">Kelengkapan Kode KPTL / KFA</div>
                <div class="small fw-bold">
                  <span class="text-success">{{ modal.data.summary.mapped_count }} Terkode</span>
                  <span v-if="modal.data.summary.unmapped_count > 0" class="text-warning-emphasis ms-2">
                    &bull; {{ modal.data.summary.unmapped_count }} Fallback Text
                  </span>
                </div>
              </div>
            </div>

            <div class="table-responsive border rounded">
              <table class="table table-sm align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    <th>Kategori</th>
                    <th>Item Tagihan RS</th>
                    <th>Kode KPTL / KFA</th>
                    <th class="text-center">Qty</th>
                    <th class="text-end">Harga Satuan</th>
                    <th class="text-end">Subtotal</th>
                    <th class="text-center">Sync</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="it in modal.data.items" :key="it.item_key">
                    <td>
                      <span class="badge bg-light text-dark border text-uppercase extra-small">{{ it.kategori }}</span>
                    </td>
                    <td>
                      <div class="small fw-semibold">{{ it.nama_item }}</div>
                      <div class="extra-small text-muted"><code>{{ it.kode_item }}</code></div>
                    </td>
                    <td>
                      <template v-if="it.kode_standar">
                        <code class="code-pill">{{ it.kode_standar }}</code>
                        <span class="extra-small text-muted ms-1">
                          ({{ it.mapping_status === 'mapped_kfa' ? 'KFA' : 'KPTL' }})
                        </span>
                        <div class="extra-small text-muted">{{ it.display_standar }}</div>
                      </template>
                      <template v-else-if="it.mapping_status === 'non_kptl'">
                        <span class="badge bg-secondary-subtle text-secondary extra-small">Non-KPTL (code.text)</span>
                      </template>
                      <template v-else>
                        <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle extra-small">
                          Belum Map {{ it.mapping_status === 'unmapped_kfa' ? 'KFA' : 'KPTL' }} (Fallback Text)
                        </span>
                      </template>
                    </td>
                    <td class="text-center small">{{ it.qty }}</td>
                    <td class="text-end small">{{ formatRupiah(it.unit_price) }}</td>
                    <td class="text-end small fw-bold">{{ formatRupiah(it.total_price) }}</td>
                    <td class="text-center">
                      <i
                        class="fas"
                        :class="it.id_charge_item ? 'fa-check-circle text-success' : 'fa-clock text-muted'"
                        :title="it.id_charge_item || 'Belum dikirim'"
                      ></i>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- TAB 2: PAYLOAD JSON FHIR -->
          <template v-else-if="modal.data && modal.tab === 'json'">
            <div class="d-flex flex-column gap-3">
              <div>
                <div class="fw-bold small mb-1">1. POST /Account</div>
                <pre class="json-box">{{ JSON.stringify(modal.data.payloads.account, null, 2) }}</pre>
              </div>
              <div>
                <div class="fw-bold small mb-1">
                  2. PATCH /Encounter/{{ modal.data.context.id_encounter }}
                  <span class="text-muted fw-normal">(Content-Type: application/json-patch+json)</span>
                </div>
                <pre class="json-box">{{ JSON.stringify(modal.data.payloads.encounter_patch, null, 2) }}</pre>
              </div>
              <div>
                <div class="fw-bold small mb-1">3. Contoh POST /ChargeItem (3 Item Pertama)</div>
                <pre class="json-box">{{ JSON.stringify(modal.data.payloads.sample_charge_items, null, 2) }}</pre>
              </div>
              <div>
                <div class="fw-bold small mb-1">4. POST /Invoice (Penutup Tagihan)</div>
                <pre class="json-box">{{ JSON.stringify(modal.data.payloads.invoice, null, 2) }}</pre>
              </div>
            </div>
          </template>
        </div>

        <div class="modal-footer-custom">
          <button class="btn btn-secondary btn-sm" @click="modal.show = false">Tutup</button>
          <button
            v-if="modal.data"
            class="btn btn-success btn-sm"
            @click="sendFromModal"
            :disabled="modal.sending"
          >
            <i class="fas" :class="modal.sending ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'"></i>
            {{ modal.data.context?.id_invoice ? 'Sync Ulang Semua ke SATUSEHAT' : 'Kirim Pipeline Billing Sekarang' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import Swal from 'sweetalert2'
import satuSehatService from '@/services/satuSehatService'

const today = new Date().toISOString().slice(0, 10)

const loading = ref(false)
const syncingBatch = ref(false)
const rows = ref([])
const sendingMap = reactive({})

const summary = reactive({
  total_nota: 0,
  account_synced: 0,
  invoice_synced: 0,
  pending: 0,
  nominal_synced: 0,
})

const filters = reactive({
  tglAwal: today,
  tglAkhir: today,
  jenis_layanan: '',
  status: '',
  keyword: '',
  page: 1,
  per_page: 20,
})

const pagination = reactive({ current_page: 1, last_page: 1, total: 0 })

const modal = reactive({
  show: false,
  loading: false,
  sending: false,
  tab: 'items',
  noRawat: '',
  data: null,
})

const formatRupiah = (val) => 'Rp ' + Number(val || 0).toLocaleString('id-ID')

const jenisBadgeClass = (jenis) => {
  if (jenis === 'IGD') return 'bg-danger-subtle text-danger border border-danger-subtle'
  if (jenis === 'Ranap') return 'bg-purple-subtle text-purple border'
  return 'bg-primary-subtle text-primary border border-primary-subtle'
}

const fetchData = async () => {
  loading.value = true
  try {
    const res = await satuSehatService.getBillingKlaim({ ...filters })
    if (res.data?.success) {
      Object.assign(summary, res.data.summary || {})
      rows.value = res.data.data?.data || []
      pagination.current_page = res.data.data?.current_page || 1
      pagination.last_page = res.data.data?.last_page || 1
      pagination.total = res.data.data?.total || 0
    }
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal memuat daftar Billing Klaim', 'error')
  } finally {
    loading.value = false
  }
}

const resetAndFetch = () => {
  filters.page = 1
  fetchData()
}

const changePage = (p) => {
  filters.page = p
  fetchData()
}

const openPreview = async (row) => {
  modal.show = true
  modal.loading = true
  modal.tab = 'items'
  modal.noRawat = row.no_rawat
  modal.data = null

  try {
    const res = await satuSehatService.previewBillingKlaim(row.no_rawat)
    if (res.data?.success) {
      modal.data = res.data
    }
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal memuat rincian billing', 'error')
    modal.show = false
  } finally {
    modal.loading = false
  }
}

const sendRow = async (row, forceUpdate = false) => {
  sendingMap[row.no_rawat] = true
  try {
    const res = await satuSehatService.sendBillingKlaim({
      no_rawat: row.no_rawat,
      force_update: forceUpdate,
    })
    Swal.fire({
      icon: res.data?.success ? 'success' : 'warning',
      title: res.data?.success ? 'Berhasil' : 'Perhatian',
      text: res.data?.message || 'Selesai',
      timer: 2000,
      showConfirmButton: false,
    })
    fetchData()
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal mengirim Billing Klaim', 'error')
  } finally {
    sendingMap[row.no_rawat] = false
  }
}

const sendFromModal = async () => {
  modal.sending = true
  try {
    const force = !!modal.data?.context?.id_invoice
    const res = await satuSehatService.sendBillingKlaim({
      no_rawat: modal.noRawat,
      force_update: force,
    })
    Swal.fire('Selesai', res.data?.message || 'Tersinkron', res.data?.success ? 'success' : 'warning')
    const prev = await satuSehatService.previewBillingKlaim(modal.noRawat)
    if (prev.data?.success) modal.data = prev.data
    fetchData()
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal mengirim Billing Klaim', 'error')
  } finally {
    modal.sending = false
  }
}

const handleSyncBatch = async () => {
  const conf = await Swal.fire({
    title: 'Sync Batch Billing Klaim?',
    text: `Akan mengirim Account + PATCH Encounter + ChargeItem + Invoice untuk nota tanggal ${filters.tglAwal} s.d. ${filters.tglAkhir}.`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Ya, Sync Sekarang',
    cancelButtonText: 'Batal',
  })
  if (!conf.isConfirmed) return

  syncingBatch.value = true
  try {
    const res = await satuSehatService.syncBatchBillingKlaim({
      tglAwal: filters.tglAwal,
      tglAkhir: filters.tglAkhir,
      jenis_layanan: filters.jenis_layanan || undefined,
    })
    Swal.fire('Selesai', res.data?.message || 'Batch sync selesai', 'success')
    fetchData()
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal sync batch', 'error')
  } finally {
    syncingBatch.value = false
  }
}

onMounted(fetchData)
</script>

<style scoped>
.ss-billing-page {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.page-header-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-left: 4px solid #0d9488;
  border-radius: 12px;
  padding: 1rem 1.25rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.header-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: #f0fdfa;
  color: #0d9488;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
}

.page-title {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
}

.page-subtitle {
  margin: 0.15rem 0 0;
  font-size: 0.8rem;
  color: #64748b;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 0.75rem;
}

@media (max-width: 1100px) {
  .kpi-grid { grid-template-columns: repeat(2, 1fr); }
}

.kpi-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 0.8rem 1rem;
}

.kpi-label {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #64748b;
}

.kpi-value {
  font-size: 1.4rem;
  font-weight: 800;
  margin-top: 0.15rem;
}

.kpi-money {
  font-size: 1.15rem;
}

.kpi-blue .kpi-value { color: #2563eb; }
.kpi-green .kpi-value { color: #16a34a; }
.kpi-amber .kpi-value { color: #d97706; }
.kpi-teal .kpi-value { color: #0d9488; }

.filter-card,
.table-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 0.9rem 1rem;
}

.table-card {
  padding: 0;
  overflow: hidden;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 0.75rem;
}

@media (max-width: 992px) {
  .filter-grid { grid-template-columns: repeat(2, 1fr); }
}

.filter-item label {
  display: block;
  font-size: 0.72rem;
  font-weight: 600;
  color: #475569;
  margin-bottom: 0.25rem;
}

.pipeline-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.step-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.22rem 0.55rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
}

.pill-ok {
  background: #dcfce7;
  color: #166534;
  border: 1px solid #bbf7d0;
}

.pill-wait {
  background: #f1f5f9;
  color: #64748b;
  border: 1px solid #e2e8f0;
}

.bg-purple-subtle {
  background: #f3e8ff;
  color: #7e22ce;
  border-color: #e9d5ff !important;
}

.extra-small {
  font-size: 0.74rem;
}

.btn-xs {
  padding: 0.25rem 0.55rem;
  font-size: 0.75rem;
  border-radius: 6px;
}

.pagination-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-top: 1px solid #e2e8f0;
}

.modal-backdrop-custom {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1055;
  padding: 1rem;
}

.modal-dialog-custom {
  background: #fff;
  border-radius: 14px;
  width: 100%;
  max-width: 980px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.22);
}

.modal-header-custom {
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.btn-close-custom {
  border: none;
  background: transparent;
  font-size: 1.5rem;
  line-height: 1;
  color: #64748b;
  cursor: pointer;
}

.modal-tabs {
  display: flex;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
  padding: 0 1.25rem;
  gap: 0.5rem;
}

.mtab-btn {
  border: none;
  background: transparent;
  padding: 0.65rem 0.85rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: #64748b;
  border-bottom: 2px solid transparent;
  cursor: pointer;
}

.mtab-btn.active {
  color: #0d6efd;
  border-bottom-color: #0d6efd;
}

.modal-body-custom {
  padding: 1rem 1.25rem;
  overflow-y: auto;
  flex: 1;
}

.modal-footer-custom {
  padding: 0.85rem 1.25rem;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.recon-banner {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 0.75rem 1rem;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
}

.code-pill {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  padding: 0.1rem 0.4rem;
  border-radius: 5px;
  font-size: 0.74rem;
  font-weight: 700;
}

.json-box {
  background: #0f172a;
  color: #e2e8f0;
  padding: 0.75rem;
  border-radius: 8px;
  font-size: 0.72rem;
  max-height: 240px;
  overflow: auto;
  margin: 0;
}
</style>
