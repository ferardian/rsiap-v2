<template>
  <div class="container-fluid py-3 px-3 px-md-4 main-bg">
    <!-- Header Section -->
    <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-3">
      <div>
        <h4 class="fw-bold text-slate-800 mb-1 d-flex align-items-center gap-2 page-title">
          <i class="fas fa-tasks text-emerald-600"></i> Evaluasi &amp; Rencana Mitigasi Risiko
        </h4>
        <p class="text-slate-500 mb-0 small">
          Tinjauan berkala efektivitas tindakan mitigasi, update status treatment, dan penyesuaian skor risiko residual.
        </p>
      </div>

      <div class="d-flex align-items-center gap-2 flex-wrap">
        <span class="badge bg-white text-slate-700 border px-3 py-2 rounded-3 shadow-sm small fw-semibold">
          Menampilkan <strong class="text-primary">{{ filteredItems.length }}</strong> dari {{ baseFilteredItems.length }} risiko
        </span>

        <!-- View Mode Switcher (Grid / Table) -->
        <div class="view-switcher bg-white border rounded-3 p-1 shadow-sm d-inline-flex align-items-center gap-1" role="group" aria-label="Mode tampilan">
          <button
            type="button"
            class="view-switch-btn"
            :class="{ 'is-active': viewMode === 'grid' }"
            title="Tampilan Grid Kartu"
            @click="setViewMode('grid')"
          >
            <i class="fas fa-th-large"></i>
            <span class="d-none d-sm-inline ms-1">Grid</span>
          </button>
          <button
            type="button"
            class="view-switch-btn"
            :class="{ 'is-active': viewMode === 'table' }"
            title="Tampilan Tabel List"
            @click="setViewMode('table')"
          >
            <i class="fas fa-list"></i>
            <span class="d-none d-sm-inline ms-1">Tabel</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Filter Panel Card -->
    <div class="card border-0 shadow-sm rounded-4 mb-3">
      <div class="card-body p-3">
        <div class="row g-2 align-items-end">
          <!-- Tahun Periode -->
          <div class="col-12 col-sm-6 col-lg-3">
            <label class="form-label fs-8 fw-bold text-muted mb-1">Tahun Periode</label>
            <select v-model="filters.id_periode" @change="fetchData" class="form-select form-select-sm">
              <option value="">Semua Periode</option>
              <option v-for="p in periodes" :key="p.id_periode" :value="p.id_periode">
                {{ p.nama_periode }} ({{ p.tahun }})
              </option>
            </select>
          </div>

          <!-- Unit Kerja / Ruang -->
          <div class="col-12 col-sm-6 col-lg-3">
            <label class="form-label fs-8 fw-bold text-muted mb-1">Unit Kerja / Ruang</label>
            <v-select
              v-model="filters.kd_departemen"
              :options="departemens"
              :reduce="u => u.dep_id"
              label="nama"
              placeholder="Semua Unit Kerja"
              class="v-select-custom v-select-filter"
            >
              <template #no-options>
                <div class="text-muted small p-2 text-center">Unit tidak ditemukan</div>
              </template>
            </v-select>
          </div>

          <!-- Tingkat Risiko Awal -->
          <div class="col-6 col-lg-3">
            <label class="form-label fs-8 fw-bold text-muted mb-1">Tingkat Risiko Awal</label>
            <select v-model="filters.level_awal" class="form-select form-select-sm">
              <option value="">Semua Tingkat</option>
              <option value="ekstrem">Ekstrem (Merah)</option>
              <option value="tinggi">Tinggi (Kuning)</option>
              <option value="sedang">Sedang (Hijau)</option>
              <option value="rendah">Rendah (Biru)</option>
            </select>
          </div>

          <!-- Penilaian Risiko Sisa -->
          <div class="col-6 col-lg-3">
            <label class="form-label fs-8 fw-bold text-muted mb-1">Penilaian Risiko Sisa</label>
            <select v-model="filters.status_sisa" class="form-select form-select-sm">
              <option value="">Semua Penilaian</option>
              <option value="belum">Belum Dinilai</option>
              <option value="sudah">Sudah Dinilai</option>
            </select>
          </div>
        </div>

        <!-- Second Row: Status Pill Tabs + Search -->
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-2.5 border-top">
          <div class="d-flex flex-wrap align-items-center gap-1.5">
            <button
              v-for="tab in statusTabs"
              :key="tab.key"
              type="button"
              class="status-pill-btn d-inline-flex align-items-center gap-1.5 text-nowrap"
              :class="{ 'is-active': filters.status_treatment === tab.key }"
              @click="filters.status_treatment = tab.key"
            >
              <span>{{ tab.label }}</span>
              <span class="status-pill-count font-monospace">{{ countByStatus(tab.key) }}</span>
            </button>
          </div>

          <div class="d-flex align-items-center gap-2 flex-grow-1 flex-md-grow-0" style="min-width: 240px; max-width: 340px;">
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-white border-end-0 text-muted">
                <i class="fas fa-search"></i>
              </span>
              <input
                v-model="filters.search"
                type="text"
                class="form-control border-start-0"
                placeholder="Cari risiko, unit, mitigasi, owner..."
              />
              <button v-if="filters.search" type="button" class="btn btn-outline-secondary" @click="filters.search = ''">
                <i class="fas fa-times"></i>
              </button>
            </div>
            <button
              v-if="hasActiveFilter"
              type="button"
              class="btn btn-sm btn-outline-danger text-nowrap"
              title="Reset semua filter"
              @click="resetFilters"
            >
              <i class="fas fa-rotate-left"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading / Empty States -->
    <div v-if="isLoading" class="card border-0 shadow-sm rounded-4">
      <div class="card-body text-center py-5 text-muted">
        <i class="fas fa-spinner fa-spin fs-3 d-block mb-2 text-primary"></i>
        Memuat data evaluasi...
      </div>
    </div>

    <div v-else-if="!filteredItems.length" class="card border-0 shadow-sm rounded-4">
      <div class="card-body text-center py-5 text-muted">
        <i class="fas fa-check-circle fs-2 text-emerald-400 d-block mb-2"></i>
        Tidak ada data risiko yang sesuai dengan filter saat ini.
      </div>
    </div>

    <!-- GRID VIEW -->
    <div v-else-if="viewMode === 'grid'" class="row g-3">
      <div v-for="item in filteredItems" :key="item.id_risiko" class="col-12 col-lg-6">
        <div class="card border-0 shadow-sm rounded-3 h-100 treatment-card">
          <div class="card-header bg-white py-2.5 px-3 border-bottom d-flex align-items-center justify-content-between">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <span class="badge" :class="getLevelBadgeClass(item.level_awal)">
                Awal: {{ item.level_awal.toUpperCase() }} ({{ item.skor_awal }})
              </span>
              <i class="fas fa-arrow-right text-muted small"></i>
              <span v-if="item.level_sisa" class="badge" :class="getLevelBadgeClass(item.level_sisa)">
                Sisa: {{ item.level_sisa.toUpperCase() }} ({{ item.skor_sisa }})
              </span>
              <span v-else class="badge bg-light text-muted border">
                Sisa: Belum Dinilai
              </span>
            </div>
            <span class="badge rounded-pill" :class="getStatusBadgeClass(item.status_treatment)">
              {{ formatStatus(item.status_treatment) }}
            </span>
          </div>

          <div class="card-body p-3">
            <div class="text-primary fw-semibold small mb-1">
              <i class="fas fa-hospital me-1"></i> {{ item.departemen?.nama || item.kd_departemen }}
              <span class="text-muted fw-normal"> | {{ item.klasifikasi?.nama_klasifikasi }}</span>
            </div>
            <h6 class="fw-bold text-slate-800 mb-2">{{ item.identifikasi_risiko }}</h6>

            <div class="bg-light p-2.5 rounded mb-3 small">
              <div class="fw-semibold text-slate-700 mb-1"><i class="fas fa-shield-alt me-1 text-primary"></i>Rencana Pengendalian Aktif:</div>
              <div v-if="item.rekom_mitigasi"><strong>Mitigasi:</strong> {{ item.rekom_mitigasi }}</div>
              <div v-if="item.rekom_avoid"><strong>Avoid:</strong> {{ item.rekom_avoid }}</div>
              <div v-if="item.rekom_segregasi"><strong>Segregasi:</strong> {{ item.rekom_segregasi }}</div>
              <div v-if="item.rekom_administrasi"><strong>Administrasi:</strong> {{ item.rekom_administrasi }}</div>
              <div v-if="item.rekom_retensi"><strong>Retensi:</strong> {{ item.rekom_retensi }}</div>
              <div v-if="item.rekom_transfer"><strong>Transfer:</strong> {{ item.rekom_transfer }}</div>
            </div>

            <div class="small mb-3">
              <span class="text-muted">Pemilik Risiko:</span> <strong>{{ item.risk_owner?.nama || '-' }}</strong>
              <span class="text-muted ms-3">Jadwal Tinjau:</span> <strong>{{ formatDateDisplay(item.tgl_tinjauan) }}</strong>
            </div>

            <div v-if="item.analisa_evaluasi" class="alert alert-info py-2 px-3 small mb-0">
              <strong>Catatan Evaluasi:</strong> {{ item.analisa_evaluasi }}
            </div>
          </div>

          <div class="card-footer bg-white py-2 px-3 border-top d-flex align-items-center justify-content-between">
            <span class="small text-muted" style="font-size: 0.75rem;">
              Update terakhir: {{ formatDateDisplay(item.updated_at) }}
            </span>
            <button @click="openQuickUpdate(item)" class="btn btn-sm btn-outline-primary">
              <i class="fas fa-edit me-1"></i> Update Evaluasi &amp; Status
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- TABLE LIST VIEW -->
    <div v-else class="card border-0 shadow-sm rounded-4 overflow-hidden">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0 eval-table">
          <thead class="table-light">
            <tr>
              <th class="ps-3 text-center" style="width: 44px;">No</th>
              <th style="min-width: 155px;">Unit &amp; Klasifikasi</th>
              <th style="min-width: 280px;">Identifikasi Risiko &amp; Mitigasi</th>
              <th class="text-center text-nowrap" style="min-width: 175px;">Skor (Awal → Sisa)</th>
              <th style="min-width: 155px;">Owner &amp; Tinjauan</th>
              <th class="text-center" style="width: 110px;">Status</th>
              <th class="pe-3 text-center" style="width: 115px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, idx) in filteredItems" :key="`tbl-${item.id_risiko}`">
              <td class="ps-3 text-center text-muted small fw-semibold font-monospace">{{ idx + 1 }}</td>
              <td>
                <div class="fw-bold text-primary small lh-sm">{{ item.departemen?.nama || item.kd_departemen }}</div>
                <span class="badge bg-light text-slate-700 border mt-1" style="font-size: 0.68rem;">
                  {{ item.klasifikasi?.nama_klasifikasi }}
                </span>
              </td>
              <td>
                <div class="fw-semibold text-slate-800 small lh-sm mb-1">{{ item.identifikasi_risiko }}</div>
                <div class="text-muted" style="font-size: 0.74rem; line-height: 1.4;">
                  <span v-if="item.rekom_mitigasi"><strong>Mitigasi:</strong> {{ item.rekom_mitigasi }}</span>
                  <span v-else-if="item.rekom_avoid"><strong>Avoid:</strong> {{ item.rekom_avoid }}</span>
                  <span v-else-if="item.rekom_administrasi"><strong>Administrasi:</strong> {{ item.rekom_administrasi }}</span>
                  <span v-else-if="item.rekom_segregasi"><strong>Segregasi:</strong> {{ item.rekom_segregasi }}</span>
                </div>
                <div v-if="item.analisa_evaluasi" class="mt-1 px-2 py-1 rounded bg-info-subtle text-info-emphasis" style="font-size: 0.72rem;">
                  <i class="fas fa-comment-dots me-1"></i>{{ item.analisa_evaluasi }}
                </div>
              </td>
              <td class="text-center">
                <div class="d-inline-flex align-items-center justify-content-center gap-1.5 flex-wrap">
                  <span class="badge" :class="getLevelBadgeClass(item.level_awal)" style="font-size: 0.7rem;">
                    {{ item.level_awal.toUpperCase() }} ({{ item.skor_awal }})
                  </span>
                  <i class="fas fa-arrow-right text-muted" style="font-size: 0.7rem;"></i>
                  <span v-if="item.level_sisa" class="badge" :class="getLevelBadgeClass(item.level_sisa)" style="font-size: 0.7rem;">
                    {{ item.level_sisa.toUpperCase() }} ({{ item.skor_sisa }})
                  </span>
                  <span v-else class="badge bg-light text-muted border" style="font-size: 0.7rem;">
                    Belum Dinilai
                  </span>
                </div>
              </td>
              <td class="small">
                <div class="fw-semibold text-slate-800 lh-sm">{{ item.risk_owner?.nama || '-' }}</div>
                <div class="text-muted mt-1" style="font-size: 0.72rem;">
                  <i class="far fa-calendar-alt me-1"></i>{{ formatDateDisplay(item.tgl_tinjauan) }}
                </div>
              </td>
              <td class="text-center">
                <span class="badge rounded-pill" :class="getStatusBadgeClass(item.status_treatment)">
                  {{ formatStatus(item.status_treatment) }}
                </span>
              </td>
              <td class="pe-3 text-center">
                <button @click="openQuickUpdate(item)" class="btn btn-sm btn-outline-primary text-nowrap">
                  <i class="fas fa-edit me-1"></i> Update
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Quick Update Modal -->
    <div class="modal fade" id="modalQuickUpdate" tabindex="-1" aria-hidden="true" ref="modalQuickRef">
      <div class="modal-dialog">
        <div class="modal-content modal-content-clean">
          <div class="modal-header bg-white border-bottom border-slate-100 py-3 px-4 d-flex align-items-center justify-content-between">
            <div class="d-flex align-items-center gap-2.5">
              <div class="modal-icon-indicator bg-primary-subtle text-primary border border-primary-subtle">
                <i class="fas fa-clipboard-check"></i>
              </div>
              <div>
                <h5 class="modal-title fs-6 fw-bold text-slate-800 mb-0">Update Evaluasi &amp; Status Mitigasi</h5>
                <small class="text-muted" style="font-size: 0.72rem;">Monitoring efektivitas penanganan risiko berkala</small>
              </div>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <form @submit.prevent="saveQuickUpdate">
            <div class="modal-body p-4 bg-slate-50">
              <div v-if="selectedItem" class="p-2.5 rounded-3 bg-white border border-slate-200 mb-3 small">
                <div class="text-primary fw-semibold" style="font-size: 0.74rem;">
                  {{ selectedItem.departemen?.nama || selectedItem.kd_departemen }} • {{ selectedItem.klasifikasi?.nama_klasifikasi }}
                </div>
                <div class="fw-semibold text-slate-800 mt-0.5">{{ selectedItem.identifikasi_risiko }}</div>
              </div>

              <div class="card p-3 border border-slate-200 rounded-3 mb-3 bg-white">
                <label class="form-label small fw-semibold text-slate-700 mb-1">Status Penanganan (Treatment)</label>
                <select v-model="quickForm.status_treatment" class="form-select form-select-sm" required>
                  <option value="open">Open (Baru Teridentifikasi)</option>
                  <option value="in_progress">In Progress (Mitigasi Sedang Berjalan)</option>
                  <option value="monitored">Monitored (Terkendali &amp; Terus Dipantau)</option>
                  <option value="closed">Closed (Risiko Selesai / Tereliminasi)</option>
                </select>
              </div>

              <div class="card p-3 border border-slate-200 rounded-3 mb-3 bg-white">
                <div class="row g-3">
                  <div class="col-6">
                    <label class="form-label small fw-semibold text-slate-700 mb-1">Dampak Sisa (D)</label>
                    <select v-model="quickForm.dampak_sisa" class="form-select form-select-sm">
                      <option :value="null">— Belum dinilai —</option>
                      <option :value="1">1 - Sangat Rendah</option>
                      <option :value="2">2 - Rendah</option>
                      <option :value="3">3 - Sedang</option>
                      <option :value="4">4 - Tinggi</option>
                      <option :value="5">5 - Sangat Tinggi</option>
                    </select>
                  </div>
                  <div class="col-6">
                    <label class="form-label small fw-semibold text-slate-700 mb-1">Probabilitas Sisa (F)</label>
                    <select v-model="quickForm.frekuensi_sisa" class="form-select form-select-sm">
                      <option :value="null">— Belum dinilai —</option>
                      <option :value="1">1 - Sangat Jarang</option>
                      <option :value="2">2 - Jarang</option>
                      <option :value="3">3 - Mungkin Terjadi</option>
                      <option :value="4">4 - Sering</option>
                      <option :value="5">5 - Sangat Sering</option>
                    </select>
                  </div>
                </div>
                <div class="mt-2 text-muted small" style="font-size: 0.72rem;">
                  Skor Residual Baru:
                  <strong v-if="quickForm.dampak_sisa && quickForm.frekuensi_sisa">
                    {{ quickForm.dampak_sisa * quickForm.frekuensi_sisa }}
                  </strong>
                  <span v-else class="fst-italic">Belum dinilai</span>
                </div>
              </div>

              <div class="card p-3 border border-slate-200 rounded-3 mb-0 bg-white">
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-slate-700 mb-1">Tanggal Tinjauan Berikutnya</label>
                  <input type="date" v-model="quickForm.tgl_tinjauan" class="form-control form-control-sm" />
                </div>

                <div class="mb-0">
                  <label class="form-label small fw-semibold text-slate-700 mb-1">Catatan Analisa &amp; Evaluasi</label>
                  <textarea v-model="quickForm.analisa_evaluasi" rows="3" class="form-control form-control-sm" placeholder="Tuliskan hasil evaluasi berkala, kendala, atau capaian mitigasi..."></textarea>
                </div>
              </div>
            </div>
            <div class="modal-footer bg-white border-top border-slate-100 py-2.5 px-4 d-flex justify-content-end gap-2">
              <button type="button" class="btn btn-sm btn-light border border-slate-200 px-3" data-bs-dismiss="modal">Batal</button>
              <button type="submit" class="btn btn-sm btn-primary px-3 shadow-sm" :disabled="isSavingQuick">
                <i class="fas" :class="isSavingQuick ? 'fa-spinner fa-spin' : 'fa-check'"></i>
                <span class="ms-1.5">{{ isSavingQuick ? 'Menyimpan...' : 'Simpan Evaluasi' }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { Modal } from 'bootstrap'
import manajemenRisikoService from '../../services/manajemenRisikoService'

const isLoading = ref(false)
const isSavingQuick = ref(false)
const viewMode = ref(localStorage.getItem('risk_evaluasi_view_mode') || 'grid')
const setViewMode = (mode) => {
  viewMode.value = mode
  localStorage.setItem('risk_evaluasi_view_mode', mode)
}
const items = ref([])
const periodes = ref([])
const departemens = ref([])
const modalQuickRef = ref(null)
const selectedItem = ref(null)
let bsModalQuick = null

const filters = reactive({
  id_periode: '',
  kd_departemen: null,
  level_awal: '',
  status_sisa: '',
  status_treatment: '',
  search: ''
})

const statusTabs = [
  { key: '', label: 'Semua Status' },
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'monitored', label: 'Monitored' },
  { key: 'closed', label: 'Closed' }
]

const quickForm = ref({
  status_treatment: 'open',
  dampak_sisa: null,
  frekuensi_sisa: null,
  tgl_tinjauan: '',
  analisa_evaluasi: ''
})

const baseFilteredItems = computed(() => {
  const q = (filters.search || '').trim().toLowerCase()
  return items.value.filter(item => {
    if (filters.kd_departemen && item.kd_departemen !== filters.kd_departemen) return false
    if (filters.level_awal && item.level_awal !== filters.level_awal) return false
    if (filters.status_sisa === 'belum' && item.skor_sisa != null) return false
    if (filters.status_sisa === 'sudah' && item.skor_sisa == null) return false
    if (q) {
      const hay = [
        item.identifikasi_risiko,
        item.departemen?.nama,
        item.klasifikasi?.nama_klasifikasi,
        item.risk_owner?.nama,
        item.rekom_avoid,
        item.rekom_mitigasi,
        item.rekom_segregasi,
        item.rekom_administrasi,
        item.rekom_retensi,
        item.rekom_transfer,
        item.analisa_evaluasi
      ].filter(Boolean).join(' ').toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const filteredItems = computed(() => {
  if (!filters.status_treatment) return baseFilteredItems.value
  return baseFilteredItems.value.filter(i => i.status_treatment === filters.status_treatment)
})

const countByStatus = (statusKey) => {
  if (!statusKey) return baseFilteredItems.value.length
  return baseFilteredItems.value.filter(i => i.status_treatment === statusKey).length
}

const hasActiveFilter = computed(() =>
  Boolean(filters.kd_departemen || filters.level_awal || filters.status_sisa || filters.status_treatment || filters.search)
)

const resetFilters = () => {
  filters.kd_departemen = null
  filters.level_awal = ''
  filters.status_sisa = ''
  filters.status_treatment = ''
  filters.search = ''
}

const formatDateInput = (val) => {
  if (!val) return ''
  const str = String(val)
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str
  const d = new Date(str)
  if (Number.isNaN(d.getTime())) return str.substring(0, 10)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const formatDateDisplay = (val) => {
  if (!val) return '-'
  const iso = formatDateInput(val)
  if (!iso) return '-'
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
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

const getStatusBadgeClass = (st) => {
  const map = {
    open: 'bg-secondary text-white',
    in_progress: 'bg-primary text-white',
    monitored: 'bg-info text-white',
    closed: 'bg-success text-white'
  }
  return map[st] || 'bg-secondary text-white'
}

const formatStatus = (st) => {
  const map = {
    open: 'Open',
    in_progress: 'In Progress',
    monitored: 'Monitored',
    closed: 'Closed'
  }
  return map[st] || st
}

const fetchMetadata = async () => {
  try {
    const res = await manajemenRisikoService.getMeta()
    if (res.data?.success) {
      const d = res.data.data
      periodes.value = d.periodes || []
      departemens.value = d.departemens || []
      const activeP = periodes.value.find(p => p.status === 'aktif') || periodes.value[0]
      if (activeP && !filters.id_periode) {
        filters.id_periode = activeP.id_periode
      }
    }
  } catch (err) {
    console.error('Failed to load evaluation metadata', err)
  }
}

const fetchData = async () => {
  isLoading.value = true
  try {
    const params = {
      id_periode: filters.id_periode || undefined
    }
    const res = await manajemenRisikoService.getAll(params)
    if (res.data?.success) {
      items.value = res.data.data || []
    }
  } catch (err) {
    console.error('Failed to load risk evaluations', err)
  } finally {
    isLoading.value = false
  }
}

const openQuickUpdate = (item) => {
  selectedItem.value = item
  quickForm.value = {
    status_treatment: item.status_treatment || 'open',
    dampak_sisa: item.dampak_sisa ?? null,
    frekuensi_sisa: item.frekuensi_sisa ?? null,
    tgl_tinjauan: formatDateInput(item.tgl_tinjauan),
    analisa_evaluasi: item.analisa_evaluasi || ''
  }
  if (bsModalQuick) bsModalQuick.show()
}

const saveQuickUpdate = async () => {
  if (!selectedItem.value) return
  if ((quickForm.value.dampak_sisa && !quickForm.value.frekuensi_sisa) || (!quickForm.value.dampak_sisa && quickForm.value.frekuensi_sisa)) {
    alert('Jika mengisi Risiko Sisa, mohon lengkapi Dampak Sisa dan Probabilitas Sisa keduanya (atau kosongkan keduanya).')
    return
  }
  isSavingQuick.value = true
  try {
    await manajemenRisikoService.updateTreatment(selectedItem.value.id_risiko, quickForm.value)
    if (bsModalQuick) bsModalQuick.hide()
    await fetchData()
  } catch (err) {
    alert('Gagal menyimpan evaluasi: ' + (err.response?.data?.message || err.message))
  } finally {
    isSavingQuick.value = false
  }
}

onMounted(async () => {
  if (modalQuickRef.value) {
    bsModalQuick = new Modal(modalQuickRef.value)
  }
  await fetchMetadata()
  await fetchData()
})
</script>

<style scoped>
.main-bg {
  background-color: #f8fafc;
  min-height: calc(100vh - 60px);
}

.fs-8 {
  font-size: 0.78rem;
}

.view-switch-btn {
  border: 0;
  background: transparent;
  color: #64748b;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 7px;
  transition: all 0.15s ease;
}

.view-switch-btn:hover:not(.is-active) {
  background-color: #f1f5f9;
  color: #1e293b;
}

.view-switch-btn.is-active {
  background-color: #0d6efd;
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(13, 110, 253, 0.25);
}

.eval-table th {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
  padding-top: 11px;
  padding-bottom: 11px;
}

.eval-table td {
  padding-top: 11px;
  padding-bottom: 11px;
  border-bottom: 1px solid #f1f5f9;
}

.status-pill-btn {
  border: 1px solid #e2e8f0;
  background-color: #f8fafc;
  color: #475569;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
  transition: all 0.16s ease;
}

.status-pill-btn:hover {
  background-color: #eff6ff;
  border-color: #bfdbfe;
  color: #1d4ed8;
}

.status-pill-btn.is-active {
  background-color: #0d6efd;
  border-color: #0d6efd;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(13, 110, 253, 0.25);
}

.status-pill-count {
  font-size: 0.68rem;
  padding: 1px 6px;
  border-radius: 999px;
  background-color: #ffffff;
  color: #475569;
  border: 1px solid #e2e8f0;
}

.status-pill-btn.is-active .status-pill-count {
  background-color: rgba(255, 255, 255, 0.22);
  color: #ffffff;
  border-color: transparent;
}

.v-select-filter :deep(.vs__dropdown-toggle) {
  background-color: #ffffff;
  border-color: #dee2e6;
  border-radius: 0.375rem;
  min-height: 31px;
  padding: 1px 4px;
  font-size: 0.82rem;
}

.v-select-filter :deep(.vs__dropdown-menu) {
  font-size: 0.82rem;
  max-height: 240px;
  z-index: 1050;
}

.treatment-card {
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.treatment-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.08) !important;
}

.card .card-header {
  background: #ffffff !important;
  background-image: none !important;
  color: #1e293b !important;
  padding: 0.85rem 1.15rem !important;
  border-bottom: 1px solid #f1f5f9 !important;
  text-align: left !important;
}

.modal-content-clean {
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.15);
}

.modal-icon-indicator {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
  flex-shrink: 0;
}
</style>
