<template>
  <div class="ss-anamnesis-page">
    <!-- Header -->
    <div class="page-header-card">
      <div class="header-left">
        <div class="header-icon">
          <i class="fas fa-notes-medical"></i>
        </div>
        <div>
          <h2 class="page-title">Anamnesis, Asesmen &amp; Resume Klinis (SOAP — SATUSEHAT)</h2>
          <p class="page-subtitle">
            Pengiriman terpadu <code>Condition</code> (Keluhan, Riwayat, Kondisi Pulang), <code>Observation</code> (Asesmen, Skrining, Fungsional),
            <code>FamilyMemberHistory</code> (RPK), <code>ClinicalImpression</code> (Rasional &amp; Prognosis), &amp; <code>ServiceRequest</code> (Kontrol/Rujukan)
          </p>
        </div>
      </div>
      <div class="header-actions">
        <button class="btn btn-outline-secondary btn-sm" @click="fetchData" :disabled="loading">
          <i class="fas fa-sync-alt" :class="{ 'fa-spin': loading }"></i> Refresh
        </button>
        <button class="btn btn-success btn-sm" @click="handleSyncBatch" :disabled="syncingBatch">
          <i class="fas fa-cloud-upload-alt" :class="{ 'fa-spin': syncingBatch }"></i>
          {{ syncingBatch ? 'Menyinkronkan...' : 'Sync Batch Periode' }}
        </button>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Kunjungan (Enc OK)</div>
        <div class="kpi-value text-dark">{{ summary.total }}</div>
        <div class="kpi-sub">Total siap sync</div>
      </div>
      <div class="kpi-card kpi-blue">
        <div class="kpi-label">Keluhan &amp; Riwayat</div>
        <div class="kpi-value">{{ summary.keluhan }} <small class="fs-6 text-muted">/ {{ summary.riwayat }}</small></div>
        <div class="kpi-sub">Chief &amp; Prev Condition</div>
      </div>
      <div class="kpi-card kpi-amber">
        <div class="kpi-label">Riwayat Keluarga</div>
        <div class="kpi-value">{{ summary.family_history }}</div>
        <div class="kpi-sub">FamilyMemberHistory</div>
      </div>
      <div class="kpi-card kpi-teal">
        <div class="kpi-label">Skrining &amp; Fungsional</div>
        <div class="kpi-value">{{ summary.skrining }} <small class="fs-6 text-muted">/ {{ summary.fungsional }}</small></div>
        <div class="kpi-sub">Observation TK000129 &amp; 47420-5</div>
      </div>
      <div class="kpi-card kpi-indigo">
        <div class="kpi-label">Rasional &amp; Prognosis</div>
        <div class="kpi-value">{{ summary.rasional_klinis }} <small class="fs-6 text-muted">/ {{ summary.prognosis }}</small></div>
        <div class="kpi-sub">ClinicalImpression</div>
      </div>
      <div class="kpi-card kpi-red">
        <div class="kpi-label">Pulang &amp; RTL Kontrol</div>
        <div class="kpi-value">{{ summary.kondisi_pulang }} <small class="fs-6 text-muted">/ {{ summary.rtl_kontrol }}</small></div>
        <div class="kpi-sub">Condition &amp; ServiceRequest</div>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="filter-card">
      <div class="filter-grid">
        <div class="filter-item">
          <label>Tanggal Awal</label>
          <input type="date" v-model="filters.tglAwal" class="form-control form-control-sm" @change="resetAndFetch" />
        </div>
        <div class="filter-item">
          <label>Tanggal Akhir</label>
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
          <label>Status Sync</label>
          <select v-model="filters.status" class="form-select form-select-sm" @change="resetAndFetch">
            <option value="">Semua Status</option>
            <option value="synced">Sudah Ada yg Tersinkron</option>
            <option value="pending">Belum Ada yg Tersinkron</option>
          </select>
        </div>
        <div class="filter-item filter-search">
          <label>Cari Pasien / No. Rawat / Dokter</label>
          <div class="input-group input-group-sm">
            <input
              type="text"
              v-model="filters.keyword"
              class="form-control"
              placeholder="Ketik No. Rawat, RM, Nama..."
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
              <th style="width: 170px;">No. Rawat &amp; Tgl</th>
              <th>Pasien &amp; Layanan</th>
              <th>Status Sub-Resource Klinis &amp; Resume</th>
              <th style="width: 175px;" class="text-end">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="4" class="text-center py-5 text-muted">
                <i class="fas fa-spinner fa-spin me-2"></i> Memuat data kunjungan...
              </td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="4" class="text-center py-5 text-muted">
                Tidak ada kunjungan dengan Encounter tersinkron pada periode ini.
              </td>
            </tr>
            <tr v-for="row in rows" :key="row.no_rawat">
              <td>
                <div class="fw-bold text-primary small">{{ row.no_rawat }}</div>
                <div class="text-muted extra-small">{{ row.tgl_registrasi }} {{ row.jam_reg }}</div>
                <span class="badge mt-1" :class="jenisBadgeClass(row.jenis_layanan)">
                  {{ row.jenis_layanan }}
                </span>
              </td>
              <td>
                <div class="fw-semibold">{{ row.nm_pasien }}</div>
                <div class="text-muted extra-small">
                  RM: {{ row.no_rkm_medis }} &bull; {{ row.nm_poli }} &bull; {{ row.nm_dokter || '-' }}
                </div>
                <div v-if="row.pesan_error" class="text-danger extra-small mt-1">
                  <i class="fas fa-exclamation-triangle me-1"></i>{{ row.pesan_error }}
                </div>
              </td>
              <td>
                <div class="res-badges">
                  <span class="res-pill" :class="row.id_condition_keluhan ? 'pill-ok' : 'pill-wait'" :title="row.id_condition_keluhan || 'Belum dikirim'">
                    <i class="fas" :class="row.id_condition_keluhan ? 'fa-check-circle' : 'fa-circle'"></i>
                    Keluhan
                  </span>
                  <span class="res-pill" :class="row.id_condition_riwayat ? 'pill-ok' : 'pill-wait'" :title="row.id_condition_riwayat || 'Belum dikirim'">
                    <i class="fas" :class="row.id_condition_riwayat ? 'fa-check-circle' : 'fa-circle'"></i>
                    Riwayat
                  </span>
                  <span class="res-pill" :class="row.id_family_history ? 'pill-ok' : 'pill-wait'" :title="row.id_family_history || 'RPK kosong / belum dikirim'">
                    <i class="fas" :class="row.id_family_history ? 'fa-check-circle' : 'fa-circle'"></i>
                    RPK
                  </span>
                  <span
                    v-if="row.jenis_layanan === 'IGD'"
                    class="res-pill"
                    :class="row.id_obs_asesmen ? 'pill-ok' : 'pill-wait'"
                    :title="row.id_obs_asesmen || 'Belum dikirim'"
                  >
                    <i class="fas" :class="row.id_obs_asesmen ? 'fa-check-circle' : 'fa-circle'"></i>
                    Asesmen IGD
                  </span>
                  <span class="res-pill" :class="row.id_obs_skrining ? 'pill-ok' : 'pill-wait'" :title="row.id_obs_skrining || 'Belum dikirim'">
                    <i class="fas" :class="row.id_obs_skrining ? 'fa-check-circle' : 'fa-circle'"></i>
                    Skrining
                  </span>
                  <span class="res-pill" :class="row.id_obs_fungsional ? 'pill-ok' : 'pill-wait'" :title="row.id_obs_fungsional || 'Belum dikirim'">
                    <i class="fas" :class="row.id_obs_fungsional ? 'fa-check-circle' : 'fa-circle'"></i>
                    Fungsional
                  </span>
                  <span class="res-pill" :class="row.id_clinical_impression ? 'pill-ok' : 'pill-wait'" :title="row.id_clinical_impression || 'Rasional Klinis belum dikirim'">
                    <i class="fas" :class="row.id_clinical_impression ? 'fa-check-circle' : 'fa-circle'"></i>
                    Rasional
                  </span>
                  <span class="res-pill" :class="row.id_prognosis ? 'pill-ok' : 'pill-wait'" :title="row.id_prognosis || 'Prognosis belum dikirim'">
                    <i class="fas" :class="row.id_prognosis ? 'fa-check-circle' : 'fa-circle'"></i>
                    Prognosis
                  </span>
                  <span class="res-pill" :class="row.id_condition_pulang ? 'pill-ok' : 'pill-wait'" :title="row.id_condition_pulang || 'Kondisi Pulang belum dikirim'">
                    <i class="fas" :class="row.id_condition_pulang ? 'fa-check-circle' : 'fa-circle'"></i>
                    Pulang
                  </span>
                  <span class="res-pill" :class="row.id_servicerequest_rtl ? 'pill-ok' : 'pill-wait'" :title="row.id_servicerequest_rtl || 'Kontrol / Rujukan belum dikirim'">
                    <i class="fas" :class="row.id_servicerequest_rtl ? 'fa-check-circle' : 'fa-circle'"></i>
                    RTL/Kontrol
                  </span>
                </div>
              </td>
              <td class="text-end">
                <div class="d-inline-flex gap-1">
                  <button
                    class="btn btn-outline-primary btn-xs"
                    @click="openPreview(row)"
                    title="Preview Detail & Kirim Satuan"
                  >
                    <i class="fas fa-eye me-1"></i>Detail
                  </button>
                  <button
                    class="btn btn-success btn-xs"
                    @click="sendAllForRow(row)"
                    :disabled="sendingMap[row.no_rawat]"
                    title="Kirim semua resource yang tersedia"
                  >
                    <i class="fas" :class="sendingMap[row.no_rawat] ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
                    Kirim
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
          Halaman {{ pagination.current_page }} dari {{ pagination.last_page }} (Total {{ pagination.total }} kunjungan)
        </div>
        <div class="d-flex gap-1">
          <button
            class="btn btn-outline-secondary btn-xs"
            :disabled="pagination.current_page <= 1"
            @click="changePage(pagination.current_page - 1)"
          >
            &laquo; Prev
          </button>
          <button
            class="btn btn-outline-secondary btn-xs"
            :disabled="pagination.current_page >= pagination.last_page"
            @click="changePage(pagination.current_page + 1)"
          >
            Next &raquo;
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Preview Detail & Kirim Satuan -->
    <div v-if="previewModal.show" class="modal-backdrop-custom" @click.self="previewModal.show = false">
      <div class="modal-dialog-custom">
        <div class="modal-header-custom">
          <div>
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-clipboard-list text-primary me-2"></i>
              Detail Anamnesis &amp; Asesmen — {{ previewModal.noRawat }}
            </h5>
            <div class="text-muted small" v-if="previewModal.data">
              {{ previewModal.data.nm_pasien }} &bull; {{ previewModal.data.jenis_layanan }} &bull;
              Encounter: <code>{{ previewModal.data.id_encounter }}</code>
            </div>
          </div>
          <button class="btn-close-custom" @click="previewModal.show = false">&times;</button>
        </div>

        <div class="modal-body-custom">
          <div v-if="previewModal.loading" class="text-center py-5 text-muted">
            <i class="fas fa-spinner fa-spin me-2"></i> Menyiapkan preview resource...
          </div>

          <div v-else-if="previewModal.data" class="resource-card-list">
            <div v-for="item in previewModal.data.items" :key="item.key" class="resource-card">
              <div class="resource-card-head">
                <div>
                  <span class="badge me-2" :class="resourceBadgeClass(item.resource_type)">
                    {{ item.resource_type }}
                  </span>
                  <span class="fw-bold">{{ item.label }}</span>
                  <span class="code-chip ms-2">{{ item.code_system }}: {{ item.code }}</span>
                </div>
                <div class="d-flex align-items-center gap-2">
                  <span v-if="item.synced_id" class="badge bg-success-subtle text-success border border-success-subtle">
                    <i class="fas fa-check-circle me-1"></i> Tersinkron
                  </span>
                  <span v-else-if="item.available" class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                    Siap Kirim
                  </span>
                  <span v-else class="badge bg-light text-muted border">
                    Data Kosong di SIMRS
                  </span>

                  <button
                    v-if="item.available"
                    class="btn btn-xs"
                    :class="item.synced_id ? 'btn-outline-secondary' : 'btn-primary'"
                    @click="sendSingleType(item.key, !!item.synced_id)"
                    :disabled="sendingType === item.key"
                  >
                    <i class="fas" :class="sendingType === item.key ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
                    {{ item.synced_id ? 'Kirim Ulang' : 'Kirim' }}
                  </button>
                  <button
                    v-if="item.payload"
                    class="btn btn-outline-dark btn-xs"
                    @click="toggleJson(item.key)"
                  >
                    {{ expandedJson[item.key] ? 'Tutup JSON' : 'JSON' }}
                  </button>
                </div>
              </div>

              <div class="resource-card-body">
                <div class="small">
                  <strong>Teks Sumber SIMRS:</strong>
                  <span v-if="item.source_text" class="text-dark ms-1">{{ item.source_text }}</span>
                  <span v-else class="text-muted fst-italic ms-1">Belum ada data di SOAP / Resume / Penilaian Awal Keperawatan.</span>
                </div>

                <div v-if="item.snomed_meta" class="extra-small mt-1 text-muted">
                  <strong>Mapping SNOMED-CT:</strong>
                  <code>{{ item.snomed_meta.code }}</code> — {{ item.snomed_meta.display }}
                  <span v-if="item.snomed_meta.matched_keyword" class="ms-1 text-success">
                    (Cocok keyword: "{{ item.snomed_meta.matched_keyword }}" [{{ item.snomed_meta.kategori }}])
                  </span>
                  <span v-else class="ms-1 text-warning-emphasis">(Fallback umum — bisa ditambah di Master Mapping Keluhan)</span>
                </div>

                <div v-if="item.synced_id" class="extra-small mt-1 text-success">
                  <strong>SATUSEHAT ID:</strong> <code>{{ item.resource_type }}/{{ item.synced_id }}</code>
                </div>

                <pre v-if="expandedJson[item.key] && item.payload" class="json-box mt-2">{{ JSON.stringify(item.payload, null, 2) }}</pre>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer-custom">
          <button class="btn btn-secondary btn-sm" @click="previewModal.show = false">Tutup</button>
          <button
            class="btn btn-success btn-sm"
            @click="sendAllInModal"
            :disabled="sendingType === 'ALL'"
          >
            <i class="fas" :class="sendingType === 'ALL' ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'"></i>
            Kirim Semua yang Tersedia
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
const sendingType = ref('')
const expandedJson = reactive({})

const summary = reactive({
  total: 0,
  keluhan: 0,
  riwayat: 0,
  asesmen: 0,
  skrining: 0,
  fungsional: 0,
  family_history: 0,
  rasional_klinis: 0,
  prognosis: 0,
  kondisi_pulang: 0,
  rtl_kontrol: 0,
})

const resourceBadgeClass = (rt) => {
  if (rt === 'Condition') return 'bg-primary'
  if (rt === 'Observation') return 'bg-info text-dark'
  if (rt === 'FamilyMemberHistory') return 'bg-warning text-dark'
  if (rt === 'ClinicalImpression') return 'bg-purple-subtle text-purple border'
  if (rt === 'ServiceRequest') return 'bg-success'
  return 'bg-secondary'
}

const filters = reactive({
  tglAwal: today,
  tglAkhir: today,
  jenis_layanan: '',
  status: '',
  keyword: '',
  page: 1,
  per_page: 20,
})

const pagination = reactive({
  current_page: 1,
  last_page: 1,
  total: 0,
})

const previewModal = reactive({
  show: false,
  loading: false,
  noRawat: '',
  data: null,
})

const jenisBadgeClass = (jenis) => {
  if (jenis === 'IGD') return 'bg-danger-subtle text-danger border border-danger-subtle'
  if (jenis === 'Ranap') return 'bg-purple-subtle text-purple border'
  return 'bg-primary-subtle text-primary border border-primary-subtle'
}

const fetchData = async () => {
  loading.value = true
  try {
    const res = await satuSehatService.getAnamnesisAsesmen({ ...filters })
    const body = res.data
    if (body?.success) {
      Object.assign(summary, body.summary || {})
      rows.value = body.data?.data || []
      pagination.current_page = body.data?.current_page || 1
      pagination.last_page = body.data?.last_page || 1
      pagination.total = body.data?.total || 0
    }
  } catch (err) {
    console.error(err)
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal memuat data Anamnesis & Asesmen', 'error')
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
  previewModal.show = true
  previewModal.loading = true
  previewModal.noRawat = row.no_rawat
  previewModal.data = null
  Object.keys(expandedJson).forEach((k) => delete expandedJson[k])

  try {
    const res = await satuSehatService.previewAnamnesisAsesmen(row.no_rawat)
    if (res.data?.success) {
      previewModal.data = res.data
    }
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal memuat preview', 'error')
    previewModal.show = false
  } finally {
    previewModal.loading = false
  }
}

const toggleJson = (key) => {
  expandedJson[key] = !expandedJson[key]
}

const sendSingleType = async (typeKey, forceUpdate = false) => {
  sendingType.value = typeKey
  try {
    const res = await satuSehatService.sendAnamnesisAsesmen({
      no_rawat: previewModal.noRawat,
      types: [typeKey],
      force_update: forceUpdate,
    })
    Swal.fire({
      icon: res.data?.success ? 'success' : 'warning',
      title: res.data?.success ? 'Berhasil' : 'Perhatian',
      text: res.data?.message || 'Selesai',
      timer: 1800,
      showConfirmButton: false,
    })
    // Refresh preview + table
    const prev = await satuSehatService.previewAnamnesisAsesmen(previewModal.noRawat)
    if (prev.data?.success) previewModal.data = prev.data
    fetchData()
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal mengirim resource', 'error')
  } finally {
    sendingType.value = ''
  }
}

const sendAllInModal = async () => {
  sendingType.value = 'ALL'
  try {
    const res = await satuSehatService.sendAnamnesisAsesmen({
      no_rawat: previewModal.noRawat,
    })
    Swal.fire('Info', res.data?.message || 'Selesai', res.data?.success ? 'success' : 'warning')
    const prev = await satuSehatService.previewAnamnesisAsesmen(previewModal.noRawat)
    if (prev.data?.success) previewModal.data = prev.data
    fetchData()
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal mengirim resource', 'error')
  } finally {
    sendingType.value = ''
  }
}

const sendAllForRow = async (row) => {
  sendingMap[row.no_rawat] = true
  try {
    const res = await satuSehatService.sendAnamnesisAsesmen({
      no_rawat: row.no_rawat,
    })
    Swal.fire({
      icon: res.data?.success ? 'success' : 'warning',
      title: res.data?.success ? 'Tersinkron' : 'Info',
      text: res.data?.message || 'Selesai',
      timer: 1800,
      showConfirmButton: false,
    })
    fetchData()
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal mengirim Anamnesis & Asesmen', 'error')
  } finally {
    sendingMap[row.no_rawat] = false
  }
}

const handleSyncBatch = async () => {
  const conf = await Swal.fire({
    title: 'Sync Batch Anamnesis & Asesmen?',
    text: `Akan mengirim Condition Anamnesis & Observation Asesmen/Skrining/Fungsional periode ${filters.tglAwal} s.d. ${filters.tglAkhir}.`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Ya, Sync Sekarang',
    cancelButtonText: 'Batal',
  })
  if (!conf.isConfirmed) return

  syncingBatch.value = true
  try {
    const res = await satuSehatService.syncBatchAnamnesisAsesmen({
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
.ss-anamnesis-page {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.page-header-card {
  background: #fff;
  border-radius: 12px;
  padding: 1rem 1.25rem;
  border: 1px solid #e2e8f0;
  border-left: 4px solid #0d6efd;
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
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: #eff6ff;
  color: #0d6efd;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
}

.page-title {
  font-size: 1.15rem;
  font-weight: 700;
  margin: 0;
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
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.75rem;
}

@media (max-width: 1200px) {
  .kpi-grid { grid-template-columns: repeat(3, 1fr); }
}

@media (max-width: 640px) {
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
  font-size: 1.45rem;
  font-weight: 800;
  margin-top: 0.15rem;
}

.kpi-sub {
  font-size: 0.68rem;
  color: #94a3b8;
}

.kpi-blue .kpi-value { color: #2563eb; }
.kpi-indigo .kpi-value { color: #4f46e5; }
.kpi-red .kpi-value { color: #dc2626; }
.kpi-amber .kpi-value { color: #d97706; }
.kpi-teal .kpi-value { color: #0d9488; }

.filter-card,
.table-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1rem;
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

.extra-small {
  font-size: 0.75rem;
}

.btn-xs {
  padding: 0.25rem 0.55rem;
  font-size: 0.75rem;
  border-radius: 6px;
}

.res-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.res-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.2rem 0.55rem;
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
  max-width: 900px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2);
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

.resource-card-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.resource-card {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  overflow: hidden;
}

.resource-card-head {
  background: #f8fafc;
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.resource-card-body {
  padding: 0.75rem 0.9rem;
}

.code-chip {
  font-size: 0.72rem;
  background: #e2e8f0;
  color: #334155;
  padding: 0.15rem 0.45rem;
  border-radius: 6px;
  font-family: monospace;
}

.json-box {
  background: #0f172a;
  color: #e2e8f0;
  padding: 0.75rem;
  border-radius: 8px;
  font-size: 0.72rem;
  max-height: 280px;
  overflow: auto;
  margin: 0;
}
</style>
