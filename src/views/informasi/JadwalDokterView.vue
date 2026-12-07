<template>
  <div class="jadwal-dokter-page">
    <!-- Top Header -->
    <div class="jadwal-header d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
      <div class="d-flex align-items-center gap-3">
        <div class="header-badge">
          <i class="fas fa-calendar-check"></i>
        </div>
        <div>
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <h1 class="page-title mb-0">Jadwal Praktik Dokter</h1>
            <span class="today-pill">
              <span class="today-dot"></span> Hari ini: {{ todayDayName }}
            </span>
          </div>
          <p class="page-subtitle mb-0">Kelola jadwal praktik dokter spesialis &amp; umum per hari dan poliklinik</p>
        </div>
      </div>

      <div class="d-flex align-items-center gap-2">
        <button type="button" class="btn btn-light border btn-sm px-3 py-2 fw-semibold action-btn" :disabled="loading" @click="loadSchedules">
          <i class="fas fa-sync-alt me-1" :class="{ 'fa-spin': loading }"></i> Refresh
        </button>
        <button type="button" class="btn btn-primary btn-sm px-3 py-2 fw-semibold action-btn shadow-sm" @click="openAddModal()">
          <i class="fas fa-plus me-2"></i> Tambah Jadwal
        </button>
      </div>
    </div>

    <!-- KPI Summary Row -->
    <div class="row g-3 mb-3">
      <div class="col-6 col-lg-3">
        <div class="kpi-card" :class="{ active: selectedDay === '' }" @click="selectedDay = ''">
          <div class="kpi-icon bg-primary-subtle text-primary">
            <i class="fas fa-calendar-alt"></i>
          </div>
          <div>
            <div class="kpi-label">Total Slot Jadwal</div>
            <div class="kpi-value">{{ allFilteredByPoliAndSearch.length }}</div>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="kpi-card" :class="{ active: selectedDay === todayDayName }" @click="selectedDay = todayDayName">
          <div class="kpi-icon bg-success-subtle text-success">
            <i class="fas fa-stethoscope"></i>
          </div>
          <div>
            <div class="kpi-label">Praktik Hari Ini</div>
            <div class="kpi-value">{{ getCountByDay(todayDayName) }}</div>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="kpi-card">
          <div class="kpi-icon bg-info-subtle text-info-emphasis">
            <i class="fas fa-user-md"></i>
          </div>
          <div>
            <div class="kpi-label">Dokter Terjadwal</div>
            <div class="kpi-value">{{ uniqueDoctorCount }}</div>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="kpi-card">
          <div class="kpi-icon bg-warning-subtle text-warning-emphasis">
            <i class="fas fa-hospital"></i>
          </div>
          <div>
            <div class="kpi-label">Poliklinik Aktif</div>
            <div class="kpi-value">{{ uniquePoliCount }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Interactive Day Tabs + Filter Toolbar -->
    <div class="toolbar-card mb-3">
      <!-- Day Tabs -->
      <div class="day-tabs-scroll mb-3">
        <button
          type="button"
          class="day-tab"
          :class="{ active: selectedDay === '' }"
          @click="selectedDay = ''"
        >
          <span>Semua Hari</span>
          <span class="day-count">{{ allFilteredByPoliAndSearch.length }}</span>
        </button>
        <button
          v-for="day in days"
          :key="day"
          type="button"
          class="day-tab"
          :class="{ active: selectedDay === day, 'is-today': day === todayDayName }"
          @click="selectedDay = day"
        >
          <span v-if="day === todayDayName" class="today-mini-dot" title="Hari Ini"></span>
          <span>{{ formatDayLabel(day) }}</span>
          <span class="day-count">{{ getCountByDay(day) }}</span>
        </button>
      </div>

      <!-- Search, Poli Filter & View Toggle -->
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2 border-top">
        <div class="d-flex flex-wrap align-items-center gap-2 flex-grow-1">
          <div class="search-wrap">
            <i class="fas fa-search search-icon"></i>
            <input
              v-model="searchQuery"
              type="text"
              class="form-control form-control-sm search-input"
              placeholder="Cari dokter, spesialis, atau poliklinik..."
            />
            <button v-if="searchQuery" type="button" class="search-clear" @click="searchQuery = ''">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div style="min-width: 240px;">
            <VueSelect
              v-model="selectedPoli"
              :options="poliList"
              :reduce="p => p.kd_poli"
              label="nm_poli"
              placeholder="Semua Poliklinik"
              class="compact-v-select"
            />
          </div>

          <button
            v-if="searchQuery || selectedPoli"
            type="button"
            class="btn btn-light border btn-sm text-muted"
            @click="searchQuery = ''; selectedPoli = ''"
          >
            <i class="fas fa-undo me-1"></i> Reset
          </button>
        </div>

        <div class="view-toggle" role="group" aria-label="Mode Tampilan">
          <button
            type="button"
            class="view-btn"
            :class="{ active: viewMode === 'grid' }"
            title="Tampilan Kartu"
            @click="viewMode = 'grid'"
          >
            <i class="fas fa-th-large"></i>
          </button>
          <button
            type="button"
            class="view-btn"
            :class="{ active: viewMode === 'table' }"
            title="Tampilan Tabel"
            @click="viewMode = 'table'"
          >
            <i class="fas fa-list"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading && schedules.length === 0" class="state-box">
      <div class="spinner-border text-primary mb-3" role="status"></div>
      <div class="fw-semibold text-dark">Memuat jadwal praktik dokter...</div>
      <div class="small text-muted">Mengambil data jadwal poliklinik aktif</div>
    </div>

    <!-- Empty State -->
    <div v-else-if="visibleSchedules.length === 0" class="state-box">
      <div class="empty-circle mb-3">
        <i class="fas fa-calendar-times"></i>
      </div>
      <h6 class="fw-bold text-dark mb-1">Tidak ada jadwal praktik ditemukan</h6>
      <p class="small text-muted mb-3">Coba pilih hari lain, ubah poliklinik, atau tambahkan jadwal baru.</p>
      <div class="d-flex justify-content-center gap-2">
        <button v-if="searchQuery || selectedPoli || selectedDay" class="btn btn-sm btn-outline-secondary" @click="resetFilters">
          Tampilkan Semua
        </button>
        <button class="btn btn-sm btn-primary" @click="openAddModal(selectedDay)">
          <i class="fas fa-plus me-1"></i> Tambah Jadwal
        </button>
      </div>
    </div>

    <!-- ==================== GRID VIEW ==================== -->
    <div v-else-if="viewMode === 'grid'" class="d-flex flex-column gap-3">
      <div v-for="day in visibleDays" :key="day" class="day-group">
        <div class="day-group-header">
          <div class="d-flex align-items-center gap-2">
            <span class="day-pill-badge" :class="{ today: day === todayDayName }">
              {{ formatDayLabel(day) }}
            </span>
            <span v-if="day === todayDayName" class="badge bg-success-subtle text-success rounded-pill">Hari Ini</span>
            <span class="small text-muted">{{ getSchedulesByDay(day).length }} jadwal praktik</span>
          </div>
          <button type="button" class="btn btn-xs btn-outline-primary" @click="openAddModal(day)">
            <i class="fas fa-plus me-1"></i> Tambah {{ formatDayLabel(day) }}
          </button>
        </div>

        <div class="row g-3 mt-1">
          <div
            v-for="schedule in getSchedulesByDay(day)"
            :key="`${schedule.kd_dokter}-${schedule.hari_kerja}-${schedule.jam_mulai}`"
            class="col-xl-4 col-md-6"
          >
            <div class="schedule-card h-100">
              <div class="card-top-bar">
                <span class="poli-pill" :style="{ background: getPoliSoftBg(schedule.kd_poli), color: getPoliColor(schedule.kd_poli) }">
                  <i class="fas fa-clinic-medical me-1"></i>
                  {{ schedule.poliklinik?.nm_poli || schedule.kd_poli || 'Poliklinik' }}
                </span>

                <div class="card-icon-actions">
                  <button type="button" class="icon-btn" title="Edit Jadwal" @click="openEditModal(schedule)">
                    <i class="fas fa-pen"></i>
                  </button>
                  <button type="button" class="icon-btn danger" title="Hapus Jadwal" @click="confirmDelete(schedule)">
                    <i class="fas fa-trash-alt"></i>
                  </button>
                </div>
              </div>

              <div class="doctor-row">
                <div class="doc-avatar" :style="{ background: getPoliSoftBg(schedule.kd_poli), color: getPoliColor(schedule.kd_poli) }">
                  {{ getDoctorInitials(schedule.dokter?.nm_dokter) }}
                </div>
                <div class="min-w-0">
                  <h6 class="doctor-name mb-1" :title="schedule.dokter?.nm_dokter">
                    {{ schedule.dokter?.nm_dokter || schedule.kd_dokter }}
                  </h6>
                  <span class="spesialis-badge">
                    {{ schedule.dokter?.spesialis?.nm_sps || 'Dokter Umum' }}
                  </span>
                </div>
              </div>

              <div class="meta-strip mt-auto">
                <div class="meta-chip time">
                  <i class="far fa-clock me-1"></i>
                  <strong>{{ formatTime(schedule.jam_mulai) }} – {{ formatTime(schedule.jam_selesai) }}</strong>
                  <span class="shift-tag ms-1">{{ getShiftLabel(schedule.jam_mulai) }}</span>
                </div>
                <div class="meta-chip kuota">
                  <i class="fas fa-users me-1"></i>
                  <span>{{ schedule.kuota ? `${schedule.kuota} pasien` : 'Tanpa batas' }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== TABLE VIEW ==================== -->
    <div v-else class="card border-0 shadow-sm rounded-4 overflow-hidden">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0 modern-table">
          <thead>
            <tr>
              <th style="width: 110px;">Hari</th>
              <th>Dokter &amp; Spesialis</th>
              <th>Poliklinik</th>
              <th style="width: 170px;">Jam Praktik</th>
              <th class="text-center" style="width: 110px;">Kuota</th>
              <th class="text-end" style="width: 110px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="schedule in visibleSchedules" :key="`${schedule.kd_dokter}-${schedule.hari_kerja}-${schedule.jam_mulai}`">
              <td>
                <span class="day-pill-badge sm" :class="{ today: schedule.hari_kerja === todayDayName }">
                  {{ formatDayLabel(schedule.hari_kerja) }}
                </span>
              </td>
              <td>
                <div class="d-flex align-items-center gap-2">
                  <div class="doc-avatar sm" :style="{ background: getPoliSoftBg(schedule.kd_poli), color: getPoliColor(schedule.kd_poli) }">
                    {{ getDoctorInitials(schedule.dokter?.nm_dokter) }}
                  </div>
                  <div>
                    <div class="fw-semibold text-dark">{{ schedule.dokter?.nm_dokter || schedule.kd_dokter }}</div>
                    <small class="text-muted">{{ schedule.dokter?.spesialis?.nm_sps || 'Dokter Umum' }}</small>
                  </div>
                </div>
              </td>
              <td>
                <span class="poli-pill" :style="{ background: getPoliSoftBg(schedule.kd_poli), color: getPoliColor(schedule.kd_poli) }">
                  {{ schedule.poliklinik?.nm_poli || schedule.kd_poli }}
                </span>
              </td>
              <td class="text-nowrap">
                <span class="fw-semibold font-monospace text-dark">
                  {{ formatTime(schedule.jam_mulai) }} – {{ formatTime(schedule.jam_selesai) }}
                </span>
                <span class="shift-tag ms-1">{{ getShiftLabel(schedule.jam_mulai) }}</span>
              </td>
              <td class="text-center">
                <span class="badge bg-light text-dark border rounded-pill">
                  {{ schedule.kuota ? `${schedule.kuota} pasien` : '-' }}
                </span>
              </td>
              <td class="text-end text-nowrap">
                <button type="button" class="btn btn-xs btn-outline-secondary me-1" title="Edit Jadwal" @click="openEditModal(schedule)">
                  <i class="fas fa-pen"></i>
                </button>
                <button type="button" class="btn btn-xs btn-outline-danger" title="Hapus Jadwal" @click="confirmDelete(schedule)">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ==================== MODAL ADD / EDIT JADWAL ==================== -->
    <div v-if="showModal" class="custom-modal-backdrop" @click.self="closeModal">
      <div class="custom-modal-dialog">
        <div class="custom-modal-header">
          <div class="d-flex align-items-center gap-2">
            <div class="modal-icon bg-primary-subtle text-primary">
              <i class="fas" :class="isEditMode ? 'fa-pen' : 'fa-calendar-plus'"></i>
            </div>
            <div>
              <h6 class="mb-0 fw-bold">{{ isEditMode ? 'Edit Jadwal Praktik' : 'Tambah Jadwal Praktik' }}</h6>
              <small class="text-muted">Atur dokter, poliklinik, jam praktik, dan kuota pasien</small>
            </div>
          </div>
          <button type="button" class="btn-close" @click="closeModal"></button>
        </div>

        <div class="custom-modal-body">
          <div class="mb-3">
            <label class="form-label small fw-semibold">Dokter <span class="text-danger">*</span></label>
            <VueSelect
              v-model="formData.kd_dokter"
              :options="dokterList"
              :reduce="dokter => dokter.kd_dokter"
              label="nm_dokter"
              placeholder="-- Pilih Dokter --"
              :disabled="isEditMode"
            />
          </div>

          <div class="row g-3 mb-3">
            <div class="col-md-5">
              <label class="form-label small fw-semibold">Hari Praktik <span class="text-danger">*</span></label>
              <select v-model="formData.hari_kerja" class="form-select form-select-sm" :disabled="isEditMode">
                <option value="">-- Pilih Hari --</option>
                <option v-for="day in days" :key="day" :value="day">{{ formatDayLabel(day) }}</option>
              </select>
            </div>
            <div class="col-md-7">
              <label class="form-label small fw-semibold">Poliklinik <span class="text-danger">*</span></label>
              <VueSelect
                v-model="formData.kd_poli"
                :options="poliListAll"
                :reduce="poli => poli.kd_poli"
                label="nm_poli"
                placeholder="-- Pilih Poliklinik --"
                class="compact-v-select"
              />
            </div>
          </div>

          <div class="row g-3 mb-3">
            <div class="col-6">
              <label class="form-label small fw-semibold">Jam Mulai <span class="text-danger">*</span></label>
              <input v-model="formData.jam_mulai" type="time" class="form-control form-control-sm" />
            </div>
            <div class="col-6">
              <label class="form-label small fw-semibold">Jam Selesai <span class="text-danger">*</span></label>
              <input v-model="formData.jam_selesai" type="time" class="form-control form-control-sm" />
            </div>
          </div>

          <div class="mb-0">
            <label class="form-label small fw-semibold">Kuota Pasien</label>
            <input v-model.number="formData.kuota" type="number" min="0" class="form-control form-control-sm" placeholder="Contoh: 40 (kosongkan jika tanpa batas)" />
          </div>
        </div>

        <div class="custom-modal-footer">
          <button type="button" class="btn btn-light border btn-sm px-3" @click="closeModal">Batal</button>
          <button type="button" class="btn btn-primary btn-sm px-3 fw-semibold" :disabled="saving" @click="saveSchedule">
            <span v-if="saving" class="spinner-border spinner-border-sm me-2"></span>
            <i v-else class="fas fa-save me-1"></i>
            {{ saving ? 'Menyimpan...' : (isEditMode ? 'Simpan Perubahan' : 'Simpan Jadwal') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import VueSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import Swal from 'sweetalert2'
import jadwalService from '@/services/jadwalService'
import dokterService from '@/services/dokterService'
import poliklinikService from '@/services/poliklinikService'

const days = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU', 'AKHAD']
const dayIndexMap = ['AKHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU']
const todayDayName = dayIndexMap[new Date().getDay()]

const loading = ref(false)
const schedules = ref([])
const searchQuery = ref('')
const selectedPoli = ref('')
const selectedDay = ref(todayDayName)
const viewMode = ref('grid')

const poliList = ref([])
const showModal = ref(false)
const isEditMode = ref(false)
const saving = ref(false)
const dokterList = ref([])
const poliListAll = ref([])

const formData = ref({
  kd_dokter: '',
  hari_kerja: '',
  jam_mulai: '',
  jam_selesai: '',
  kd_poli: '',
  kuota: null
})

// Color helpers per poli
const poliPalette = [
  { main: '#2563eb', soft: '#eff6ff' },
  { main: '#059669', soft: '#ecfdf5' },
  { main: '#7c3aed', soft: '#f5f3ff' },
  { main: '#0891b2', soft: '#ecfeff' },
  { main: '#d97706', soft: '#fffbeb' },
  { main: '#db2777', soft: '#fdf2f8' },
]
const hashStr = (str) => {
  let h = 0
  for (let i = 0; i < (str || '').length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h
}
const getPoliColor = (kd) => poliPalette[hashStr(kd) % poliPalette.length].main
const getPoliSoftBg = (kd) => poliPalette[hashStr(kd) % poliPalette.length].soft

const formatDayLabel = (day) => {
  if (day === 'AKHAD') return 'Ahad / Minggu'
  return day.charAt(0) + day.slice(1).toLowerCase()
}

const getDoctorInitials = (name) => {
  if (!name) return 'DR'
  const cleaned = String(name).replace(/^(dr\.?|drg\.?|prof\.?)\s*/i, '').trim()
  const parts = cleaned.split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

const formatTime = (time) => (time ? time.substring(0, 5) : '-')

const getShiftLabel = (jamMulai) => {
  const hour = parseInt((jamMulai || '08').substring(0, 2), 10)
  if (hour < 12) return 'Pagi'
  if (hour < 16) return 'Siang'
  return 'Sore'
}

// Instant client-side filtering
const allFilteredByPoliAndSearch = computed(() => {
  let list = schedules.value
  if (selectedPoli.value) {
    list = list.filter(s => s.kd_poli === selectedPoli.value)
  }
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim()
    list = list.filter(s =>
      (s.dokter?.nm_dokter || '').toLowerCase().includes(q) ||
      (s.dokter?.spesialis?.nm_sps || '').toLowerCase().includes(q) ||
      (s.poliklinik?.nm_poli || '').toLowerCase().includes(q)
    )
  }
  return list
})

const getCountByDay = (day) => allFilteredByPoliAndSearch.value.filter(s => s.hari_kerja === day).length

const getSchedulesByDay = (day) => {
  return allFilteredByPoliAndSearch.value
    .filter(s => s.hari_kerja === day)
    .sort((a, b) => (a.jam_mulai || '').localeCompare(b.jam_mulai || ''))
}

const visibleDays = computed(() => {
  const targetDays = selectedDay.value ? [selectedDay.value] : days
  return targetDays.filter(d => getSchedulesByDay(d).length > 0)
})

const visibleSchedules = computed(() => {
  const list = selectedDay.value
    ? getSchedulesByDay(selectedDay.value)
    : [...allFilteredByPoliAndSearch.value].sort((a, b) => {
        const dDiff = days.indexOf(a.hari_kerja) - days.indexOf(b.hari_kerja)
        return dDiff !== 0 ? dDiff : (a.jam_mulai || '').localeCompare(b.jam_mulai || '')
      })
  return list
})

const uniqueDoctorCount = computed(() => new Set(visibleSchedules.value.map(s => s.kd_dokter)).size)
const uniquePoliCount = computed(() => new Set(visibleSchedules.value.map(s => s.kd_poli)).size)

const resetFilters = () => {
  searchQuery.value = ''
  selectedPoli.value = ''
  selectedDay.value = ''
}

// API Calls
const loadSchedules = async () => {
  loading.value = true
  try {
    const response = await jadwalService.getJadwalDokter({ limit: 1000 })
    schedules.value = response.data.data || []

    const uniquePoli = new Map()
    schedules.value.forEach(s => {
      if (s.poliklinik && !uniquePoli.has(s.kd_poli)) {
        uniquePoli.set(s.kd_poli, s.poliklinik)
      }
    })
    poliList.value = Array.from(uniquePoli.values()).sort((a, b) => (a.nm_poli || '').localeCompare(b.nm_poli || ''))
  } catch (error) {
    console.error('Error loading schedules:', error)
  } finally {
    loading.value = false
  }
}

const loadDokterList = async () => {
  try {
    const response = await dokterService.getAllDokter({ limit: 1000 })
    dokterList.value = response.data.data || []
  } catch (error) {
    console.error('Error loading dokter:', error)
  }
}

const loadPoliList = async () => {
  try {
    const response = await poliklinikService.getAllPoliklinik({ limit: 1000 })
    poliListAll.value = response.data.data || []
  } catch (error) {
    console.error('Error loading poli:', error)
  }
}

// Modal Actions
const openAddModal = (prefillDay = '') => {
  isEditMode.value = false
  formData.value = {
    kd_dokter: '',
    hari_kerja: prefillDay || (selectedDay.value || todayDayName),
    jam_mulai: '08:00',
    jam_selesai: '12:00',
    kd_poli: selectedPoli.value || '',
    kuota: null
  }
  showModal.value = true
}

const openEditModal = (schedule) => {
  isEditMode.value = true
  formData.value = {
    kd_dokter: schedule.kd_dokter,
    hari_kerja: schedule.hari_kerja,
    jam_mulai: (schedule.jam_mulai || '').substring(0, 5),
    jam_selesai: (schedule.jam_selesai || '').substring(0, 5),
    kd_poli: schedule.kd_poli,
    kuota: schedule.kuota,
    originalJamMulai: schedule.jam_mulai
  }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
}

const saveSchedule = async () => {
  if (!formData.value.kd_dokter || !formData.value.hari_kerja || !formData.value.jam_mulai ||
      !formData.value.jam_selesai || !formData.value.kd_poli) {
    Swal.fire({ icon: 'warning', title: 'Data Tidak Lengkap', text: 'Mohon lengkapi semua field yang wajib diisi.' })
    return
  }
  if (formData.value.jam_selesai <= formData.value.jam_mulai) {
    Swal.fire({ icon: 'warning', title: 'Jam Tidak Valid', text: 'Jam selesai harus lebih besar dari jam mulai.' })
    return
  }

  saving.value = true
  try {
    const dataToSend = {
      ...formData.value,
      jam_mulai: formData.value.jam_mulai + ':00',
      jam_selesai: formData.value.jam_selesai + ':00'
    }

    if (isEditMode.value) {
      const searchKey = formData.value.originalJamMulai || dataToSend.jam_mulai
      await jadwalService.updateJadwal(dataToSend.kd_dokter, dataToSend.hari_kerja, searchKey, dataToSend)
    } else {
      await jadwalService.createJadwal(dataToSend)
    }

    Swal.fire({
      icon: 'success',
      title: 'Berhasil!',
      text: `Jadwal berhasil ${isEditMode.value ? 'diperbarui' : 'ditambahkan'}`,
      timer: 1800,
      showConfirmButton: false
    })

    closeModal()
    loadSchedules()
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Gagal Menyimpan',
      text: error.response?.data?.message || 'Terjadi kesalahan saat menyimpan jadwal'
    })
  } finally {
    saving.value = false
  }
}

const confirmDelete = async (schedule) => {
  const result = await Swal.fire({
    icon: 'warning',
    title: 'Hapus Jadwal?',
    html: `Yakin ingin menghapus jadwal <strong>${schedule.dokter?.nm_dokter}</strong> pada hari <strong>${formatDayLabel(schedule.hari_kerja)}</strong> (${formatTime(schedule.jam_mulai)} – ${formatTime(schedule.jam_selesai)})?`,
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#64748b',
    confirmButtonText: 'Ya, Hapus',
    cancelButtonText: 'Batal'
  })

  if (!result.isConfirmed) return

  try {
    await jadwalService.deleteJadwal(schedule.kd_dokter, schedule.hari_kerja, schedule.jam_mulai)
    Swal.fire({ icon: 'success', title: 'Terhapus', text: 'Jadwal berhasil dihapus', timer: 1600, showConfirmButton: false })
    loadSchedules()
  } catch (error) {
    Swal.fire({ icon: 'error', title: 'Gagal Menghapus', text: error.response?.data?.message || 'Terjadi kesalahan saat menghapus jadwal' })
  }
}

onMounted(() => {
  loadSchedules()
  loadDokterList()
  loadPoliList()
})
</script>

<style scoped>
.jadwal-dokter-page {
  padding-bottom: 2rem;
}

/* Header */
.jadwal-header {
  background: #fff;
  padding: 1.15rem 1.35rem;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}
.header-badge {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: linear-gradient(135deg, #0ea5e9, #2563eb);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
  flex-shrink: 0;
  box-shadow: 0 6px 14px rgba(37, 99, 235, 0.22);
}
.page-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}
.page-subtitle {
  font-size: 0.82rem;
  color: #64748b;
}
.today-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 99px;
}
.today-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #10b981;
}
.action-btn {
  border-radius: 10px;
  font-size: 0.82rem;
}

/* KPI Cards */
.kpi-card {
  background: #fff;
  border: 1.5px solid #e2e8f0;
  border-radius: 14px;
  padding: 0.9rem 1rem;
  display: flex;
  align-items: center;
  gap: 0.85rem;
  cursor: pointer;
  transition: all 0.18s ease;
}
.kpi-card:hover {
  border-color: #cbd5e1;
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.06);
}
.kpi-card.active {
  border-color: #2563eb;
  background: #f8fbff;
}
.kpi-icon {
  width: 40px;
  height: 40px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  flex-shrink: 0;
}
.kpi-label {
  font-size: 0.73rem;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.kpi-value {
  font-size: 1.35rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.2;
}

/* Toolbar & Day Tabs */
.toolbar-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 0.85rem 1rem;
}
.day-tabs-scroll {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  gap: 6px;
  padding-bottom: 2px;
}
.day-tab {
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #475569;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 10px;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.15s ease;
}
.day-tab:hover {
  background: #f1f5f9;
  color: #0f172a;
}
.day-tab.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  box-shadow: 0 3px 8px rgba(37, 99, 235, 0.25);
}
.day-tab.active .day-count {
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
}
.day-count {
  font-size: 0.7rem;
  background: #e2e8f0;
  color: #475569;
  padding: 1px 6px;
  border-radius: 99px;
}
.today-mini-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #10b981;
}
.day-tab.active .today-mini-dot {
  background: #86efac;
}

.search-wrap {
  position: relative;
  min-width: 250px;
}
.search-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  font-size: 0.8rem;
}
.search-input {
  padding-left: 32px;
  padding-right: 28px;
  border-radius: 10px;
  border-color: #e2e8f0;
  background: #f8fafc;
}
.search-input:focus {
  background: #fff;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
}
.search-clear {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  border: 0;
  background: transparent;
  color: #94a3b8;
  font-size: 0.75rem;
}
.view-toggle {
  display: inline-flex;
  background: #f1f5f9;
  padding: 3px;
  border-radius: 10px;
}
.view-btn {
  border: 0;
  background: transparent;
  color: #64748b;
  width: 32px;
  height: 28px;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.82rem;
}
.view-btn.active {
  background: #fff;
  color: #2563eb;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

/* Day Group */
.day-group {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 1.1rem 1.2rem;
}
.day-group-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 0.75rem;
  margin-bottom: 0.25rem;
  border-bottom: 1px solid #f1f5f9;
}
.day-pill-badge {
  background: #eff6ff;
  color: #1d4ed8;
  font-weight: 700;
  font-size: 0.82rem;
  padding: 4px 12px;
  border-radius: 8px;
}
.day-pill-badge.today {
  background: #dcfce7;
  color: #15803d;
}
.day-pill-badge.sm {
  font-size: 0.74rem;
  padding: 2px 8px;
}

/* Schedule Cards */
.schedule-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 0.95rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}
.schedule-card:hover {
  transform: translateY(-2px);
  border-color: #cbd5e1;
  box-shadow: 0 10px 22px rgba(15, 23, 42, 0.06);
}
.card-top-bar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}
.poli-pill {
  display: inline-flex;
  align-items: center;
  font-size: 0.74rem;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 8px;
  line-height: 1.3;
}
.card-icon-actions {
  display: inline-flex;
  gap: 4px;
  flex-shrink: 0;
}
.icon-btn {
  width: 28px;
  height: 28px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #64748b;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.72rem;
  transition: all 0.15s ease;
}
.icon-btn:hover {
  background: #f1f5f9;
  color: #0f172a;
}
.icon-btn.danger:hover {
  background: #fef2f2;
  border-color: #fecaca;
  color: #dc2626;
}
.doctor-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.doc-avatar {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  font-weight: 700;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.doc-avatar.sm {
  width: 32px;
  height: 32px;
  font-size: 0.72rem;
  border-radius: 9px;
}
.doctor-name {
  font-size: 0.94rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.3;
}
.spesialis-badge {
  display: inline-block;
  font-size: 0.73rem;
  color: #64748b;
  background: #f1f5f9;
  padding: 2px 8px;
  border-radius: 6px;
  font-weight: 500;
}
.meta-strip {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  padding-top: 0.65rem;
  border-top: 1px solid #f1f5f9;
}
.meta-chip {
  font-size: 0.78rem;
  color: #334155;
  display: inline-flex;
  align-items: center;
}
.meta-chip.time i {
  color: #2563eb;
}
.meta-chip.kuota {
  color: #64748b;
}
.shift-tag {
  font-size: 0.66rem;
  font-weight: 600;
  background: #e0f2fe;
  color: #0369a1;
  padding: 1px 6px;
  border-radius: 6px;
}

/* Table */
.modern-table thead th {
  background: #f8fafc;
  color: #64748b;
  font-size: 0.73rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border-bottom: 1px solid #e2e8f0;
  padding: 0.75rem 1rem;
}
.modern-table tbody td {
  padding: 0.72rem 1rem;
  border-color: #f1f5f9;
}
.btn-xs {
  padding: 0.2rem 0.5rem;
  font-size: 0.74rem;
}

/* States */
.state-box {
  background: #fff;
  border: 1px dashed #cbd5e1;
  border-radius: 16px;
  padding: 3.5rem 1.5rem;
  text-align: center;
}
.empty-circle {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: #f1f5f9;
  color: #94a3b8;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.35rem;
}

/* Modal */
.custom-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(2px);
  z-index: 1055;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.custom-modal-dialog {
  width: 100%;
  max-width: 560px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.22);
  overflow: visible;
  animation: popIn 0.16s ease-out;
}
@keyframes popIn {
  from { opacity: 0; transform: scale(0.96) translateY(6px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
.custom-modal-header {
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}
.custom-modal-body {
  padding: 1.15rem 1.25rem;
}
.custom-modal-footer {
  padding: 0.85rem 1.25rem;
  background: #f8fafc;
  border-top: 1px solid #f1f5f9;
  border-radius: 0 0 16px 16px;
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
.modal-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
  flex-shrink: 0;
}

:deep(.compact-v-select .vs__dropdown-toggle) {
  min-height: 31px;
  padding: 0 4px;
  border-radius: 10px;
  border-color: #e2e8f0;
  background: #f8fafc;
  font-size: 0.82rem;
}
</style>
