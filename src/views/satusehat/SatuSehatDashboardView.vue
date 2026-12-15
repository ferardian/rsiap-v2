<template>
  <div class="satusehat-dashboard-view p-3 p-md-4">
    <!-- Header -->
    <div class="card border-0 shadow-sm rounded-4 mb-4 overflow-hidden">
      <div class="card-body p-4 d-flex flex-wrap justify-content-between align-items-center gap-3 header-gradient">
        <div class="d-flex align-items-center gap-3">
          <div class="header-icon rounded-4 d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary">
            <i class="fas fa-notes-medical fa-xl"></i>
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <h3 class="page-title mb-0 fw-bold text-dark">SatuSehat Dashboard</h3>
              <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-1 fs-8">
                <i class="fas fa-circle me-1" style="font-size: 0.5rem;"></i> FHIR R4 Terhubung
              </span>
            </div>
            <p class="text-muted small mb-0 mt-1">
              Ringkasan status sinkronisasi data klinis, penunjang, &amp; farmasi ke SatuSehat Kemenkes
            </p>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2 flex-wrap">
          <span v-if="stats.last_update && stats.last_update !== '-'" class="badge bg-light text-secondary border px-3 py-2 rounded-3 fw-normal">
            <i class="far fa-clock me-1"></i> Update: {{ formatDateTime(stats.last_update) }}
          </span>
          <button class="btn btn-primary btn-sm rounded-3 px-3 py-2 fw-semibold shadow-sm" @click="fetchStats" :disabled="loading">
            <i :class="['fas fa-sync-alt me-1', { 'fa-spin': loading }]"></i> Refresh Stats
          </button>
        </div>
      </div>

      <!-- Period Filter Bar -->
      <div class="card-footer bg-white border-top px-4 py-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <span class="text-muted fs-8 fw-semibold">
            <i class="far fa-calendar-alt me-1 text-primary"></i> Periode:
          </span>
          <div class="btn-group btn-group-sm" role="group">
            <button
              v-for="p in periodOptions"
              :key="p.value"
              type="button"
              class="btn"
              :class="selectedPeriod === p.value ? 'btn-primary fw-semibold' : 'btn-outline-secondary'"
              @click="selectPeriod(p.value)"
              :disabled="loading"
            >
              {{ p.label }}
            </button>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2 flex-wrap">
          <input
            v-model="customStartDate"
            type="date"
            class="form-control form-control-sm"
            style="width: 140px;"
            @change="onCustomDateChange"
          />
          <span class="text-muted fs-8">s/d</span>
          <input
            v-model="customEndDate"
            type="date"
            class="form-control form-control-sm"
            style="width: 140px;"
            @change="onCustomDateChange"
          />
          <button
            v-if="selectedPeriod === 'custom'"
            type="button"
            class="btn btn-sm btn-outline-primary fw-semibold"
            @click="fetchStats"
            :disabled="loading || !customStartDate || !customEndDate"
          >
            Terapkan
          </button>
        </div>
      </div>
    </div>

    <!-- Compact Resource & Error Cards Grid (All Resources Unified) -->
    <div class="row g-2 g-md-3 mb-4">
      <!-- Encounter (7d + all-time) -->
      <div class="col-6 col-md-4 col-lg-3 col-xl-2">
        <router-link to="/satusehat/encounter" class="card border-0 shadow-sm rounded-3 h-100 kpi-card text-decoration-none">
          <div class="card-body p-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div class="icon-box-xs bg-primary-soft text-primary">
                <i class="fas fa-hospital-user"></i>
              </div>
              <span class="badge bg-primary-subtle text-primary rounded-pill px-2 py-0 fs-9 fw-bold">
                {{ encounterPercent }}% ({{ isPeriodFiltered ? 'Periode' : 'Semua' }})
              </span>
            </div>
            <div class="text-muted text-uppercase fs-9 fw-bold tracking-wider text-truncate">Encounters</div>
            <div class="d-flex align-items-baseline gap-1 mt-1">
              <span class="fs-5 fw-bold text-dark font-monospace">{{ formatNumber(stats.encounter.success) }}</span>
              <span class="text-muted fs-9 text-nowrap">/ {{ formatNumber(stats.encounter.total) }}</span>
            </div>
            <div class="progress mt-2 rounded-pill" style="height: 4px;">
              <div class="progress-bar bg-primary rounded-pill" :style="{ width: encounterPercent + '%' }"></div>
            </div>
            <div class="text-muted fs-9 mt-1 text-truncate">
              {{ isPeriodFiltered ? `Total semua: ${formatNumber(stats.encounter.all_time)}` : 'Total registrasi pasien' }}
            </div>
          </div>
        </router-link>
      </div>

      <!-- Core & Extra Resources Compact Cards -->
      <div v-for="card in allResourceCards" :key="card.key" class="col-6 col-md-4 col-lg-3 col-xl-2">
        <router-link :to="card.route" class="card border-0 shadow-sm rounded-3 h-100 kpi-card text-decoration-none">
          <div class="card-body p-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div :class="['icon-box-xs', card.colorClass]" :style="card.style">
                <i :class="['fas', card.icon]"></i>
              </div>
              <span v-if="card.tag" class="badge bg-light text-secondary border rounded-pill px-2 py-0 fs-9 fw-semibold">{{ card.tag }}</span>
            </div>
            <div class="text-muted text-uppercase fs-9 fw-bold tracking-wider text-truncate" :title="card.label">{{ card.label }}</div>
            <div class="fs-5 fw-bold text-dark font-monospace mt-1">{{ formatNumber(card.count) }}</div>
            <div class="text-muted fs-9 mt-1 text-truncate">{{ card.sub }}</div>
          </div>
        </router-link>
      </div>

      <!-- Error Log Compact Card -->
      <div class="col-6 col-md-4 col-lg-3 col-xl-2">
        <div class="card border-0 shadow-sm rounded-3 h-100 kpi-card border border-danger-subtle">
          <div class="card-body p-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div class="icon-box-xs bg-danger-soft text-danger">
                <i class="fas fa-exclamation-triangle"></i>
              </div>
              <span class="badge bg-danger-subtle text-danger rounded-pill px-2 py-0 fs-9 fw-bold">Log Error</span>
            </div>
            <div class="text-muted text-uppercase fs-9 fw-bold tracking-wider text-truncate">Total Errors</div>
            <div class="fs-5 fw-bold text-danger font-monospace mt-1">{{ formatNumber(stats.errors.total) }}</div>
            <div class="text-muted fs-9 mt-1 text-truncate">Perlu tindak lanjut</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Error Analytics & Recent Error Log -->
    <div class="row g-4 mb-4">
      <!-- Breakdown Error per Resource -->
      <div class="col-12 col-lg-5">
        <div class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-header bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
            <h6 class="mb-0 fw-bold text-dark">
              <i class="fas fa-chart-bar text-danger me-2"></i> Sebaran Error per Resource
            </h6>
            <span class="badge bg-danger-subtle text-danger rounded-pill px-2 py-1 fs-8">Top 10</span>
          </div>
          <div class="card-body p-4">
            <div v-if="!stats.errors.breakdown || stats.errors.breakdown.length === 0" class="text-center text-muted py-4">
              <i class="fas fa-check-circle fa-2x text-success mb-2"></i>
              <p class="mb-0 small">Tidak ada catatan error saat ini.</p>
            </div>
            <div v-else class="d-flex flex-column gap-3">
              <div v-for="err in stats.errors.breakdown" :key="err.tipe_resource">
                <div class="d-flex justify-content-between align-items-center mb-1">
                  <span class="small fw-semibold text-dark text-truncate me-2">{{ err.tipe_resource }}</span>
                  <span class="small fw-bold text-danger font-monospace text-nowrap">
                    {{ formatNumber(err.total) }} ({{ calculatePercent(err.total, stats.errors.total) }}%)
                  </span>
                </div>
                <div class="progress rounded-pill" style="height: 6px;">
                  <div
                    class="progress-bar bg-danger rounded-pill"
                    :style="{ width: Math.max(3, calculatePercent(err.total, stats.errors.total)) + '%' }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Error Logs -->
      <div class="col-12 col-lg-7">
        <div class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-header bg-white border-bottom py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h6 class="mb-0 fw-bold text-dark">
              <i class="fas fa-bug text-warning me-2"></i> Log Error Terbaru
            </h6>
            <div class="input-group input-group-sm" style="width: 240px;">
              <span class="input-group-text bg-white border-end-0 text-muted"><i class="fas fa-search"></i></span>
              <input
                v-model="errorSearch"
                type="text"
                class="form-control border-start-0"
                placeholder="Cari No. Rawat / Resource..."
              />
            </div>
          </div>
          <div class="card-body p-0">
            <div class="table-responsive" style="max-height: 410px;">
              <table class="table table-hover align-middle mb-0">
                <thead class="table-light small text-uppercase sticky-top">
                  <tr>
                    <th class="ps-4 py-2">No. Rawat</th>
                    <th class="py-2">Resource</th>
                    <th class="py-2">Pesan Error</th>
                    <th class="pe-4 py-2 text-end">Waktu</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="filteredRecentErrors.length === 0">
                    <td colspan="4" class="text-center py-4 text-muted small">
                      Tidak ada log error yang cocok.
                    </td>
                  </tr>
                  <tr v-for="(item, idx) in filteredRecentErrors" :key="idx">
                    <td class="ps-4 font-monospace small fw-semibold text-nowrap text-primary">{{ item.no_rawat }}</td>
                    <td>
                      <span class="badge bg-light text-dark border fs-8 text-nowrap">{{ item.tipe_resource }}</span>
                    </td>
                    <td class="small text-muted" style="max-width: 280px;">
                      <span class="d-block text-truncate" :title="formatErrorMessage(item.pesan_error)">
                        {{ formatErrorMessage(item.pesan_error) }}
                      </span>
                    </td>
                    <td class="pe-4 text-end small text-muted text-nowrap font-monospace">
                      {{ formatShortTime(item.last_sync) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Links Grid -->
    <div class="card border-0 shadow-sm rounded-4">
      <div class="card-header bg-white border-bottom py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <h5 class="mb-0 fw-bold text-dark">Akses Cepat Monitoring Modul</h5>
          <span class="text-muted fs-8">Pilih modul untuk sinkronisasi manual, mapping kode, atau pengecekan detail</span>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="btn-group btn-group-sm" role="group">
            <button
              v-for="cat in linkCategories"
              :key="cat"
              type="button"
              class="btn"
              :class="selectedLinkCategory === cat ? 'btn-primary' : 'btn-outline-secondary'"
              @click="selectedLinkCategory = cat"
            >
              {{ cat }}
            </button>
          </div>
          <div class="input-group input-group-sm" style="width: 210px;">
            <span class="input-group-text bg-white border-end-0 text-muted"><i class="fas fa-search"></i></span>
            <input
              v-model="linkSearch"
              type="text"
              class="form-control border-start-0"
              placeholder="Cari modul..."
            />
          </div>
        </div>
      </div>
      <div class="card-body p-4">
        <div class="row g-3">
          <div v-for="link in filteredQuickLinks" :key="link.path" class="col-12 col-sm-6 col-md-4 col-lg-3">
            <router-link :to="link.path" class="quick-link-card text-decoration-none">
              <div class="d-flex align-items-center gap-3 overflow-hidden">
                <div :class="['icon-box-sm', link.colorClass]" :style="link.style">
                  <i :class="['fas', link.icon]"></i>
                </div>
                <div class="overflow-hidden">
                  <h6 class="mb-0 text-dark fw-bold text-truncate">{{ link.title }}</h6>
                  <span class="fs-8 text-muted d-block text-truncate">{{ link.subtitle }}</span>
                </div>
              </div>
              <i class="fas fa-chevron-right text-muted ms-auto small"></i>
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import satuSehatService from '@/services/satuSehatService'

export default {
  name: 'SatuSehatDashboardView',
  data() {
    return {
      loading: false,
      selectedPeriod: 'all',
      customStartDate: '',
      customEndDate: '',
      periodOptions: [
        { value: 'all', label: 'Semua' },
        { value: 'today', label: 'Hari Ini' },
        { value: '7d', label: '7 Hari' },
        { value: '30d', label: '30 Hari' },
        { value: 'month', label: 'Bulan Ini' }
      ],
      errorSearch: '',
      linkSearch: '',
      selectedLinkCategory: 'Semua',
      linkCategories: ['Semua', 'Klinis', 'Penunjang', 'Farmasi', 'Master'],
      stats: {
        encounter: { total: 0, success: 0, all_time: 0 },
        observation: { success: 0 },
        condition: { success: 0 },
        procedure: { success: 0 },
        medicationRequest: { success: 0 },
        errors: { total: 0, breakdown: [], recent: [] },
        extra_resources: [],
        last_update: '-'
      },
      quickLinks: [
        { title: 'Encounter', subtitle: 'Monitoring Kunjungan', path: '/satusehat/encounter', icon: 'fa-hospital-user', colorClass: 'bg-primary-soft text-primary', category: 'Klinis' },
        { title: 'Observation', subtitle: 'Monitoring Vital Signs', path: '/satusehat/observation', icon: 'fa-heartbeat', colorClass: 'bg-success-soft text-success', category: 'Klinis' },
        { title: 'Condition', subtitle: 'Monitoring Diagnosa', path: '/satusehat/condition', icon: 'fa-diagnoses', colorClass: 'bg-info-soft text-info', category: 'Klinis' },
        { title: 'Procedure', subtitle: 'Monitoring Tindakan', path: '/satusehat/procedure', icon: 'fa-clipboard-list', colorClass: 'bg-purple-soft text-purple', category: 'Klinis' },
        { title: 'Alergi Pasien', subtitle: 'AllergyIntolerance', path: '/satusehat/allergy', icon: 'fa-allergies', colorClass: 'bg-danger-soft text-danger', category: 'Klinis' },
        { title: 'Imunisasi Pasien', subtitle: 'Immunization / Vaksin', path: '/satusehat/immunization', icon: 'fa-syringe', colorClass: 'bg-info-soft text-info', style: 'background-color: rgba(13, 148, 136, 0.1); color: #0d9488;', category: 'Klinis' },
        { title: 'Medication', subtitle: 'Monitoring Resep Obat', path: '/satusehat/medication-request', icon: 'fa-pills', colorClass: 'bg-orange-soft', category: 'Farmasi' },
        { title: 'Dispense', subtitle: 'Serah Terima Obat', path: '/satusehat/medication-dispense', icon: 'fa-hand-holding-medical', colorClass: 'bg-success-soft text-success', category: 'Farmasi' },
        { title: 'SR. Radiologi', subtitle: 'Permintaan Radiologi', path: '/satusehat/servicerequest-radiology', icon: 'fa-x-ray', colorClass: 'bg-primary-soft text-primary', category: 'Penunjang' },
        { title: 'Obs. Lab', subtitle: 'Hasil Lab PK', path: '/satusehat/observation-lab', icon: 'fa-microscope', colorClass: 'bg-purple-soft text-purple', category: 'Penunjang' },
        { title: 'DR. Lab', subtitle: 'Report Lab PK', path: '/satusehat/diagnosticreport-lab', icon: 'fa-file-medical', colorClass: 'bg-success-soft text-success', category: 'Penunjang' },
        { title: 'Diet Pasien', subtitle: 'Discharge Diet / Gizi', path: '/satusehat/diet', icon: 'fa-utensils', colorClass: 'bg-success-soft text-success', category: 'Klinis' },
        { title: 'Nutrition Order', subtitle: 'Order Nutrisi / Diet', path: '/satusehat/nutrition-order', icon: 'fa-apple-alt', colorClass: 'bg-success-soft text-success', category: 'Klinis' },
        { title: 'Mapping Nutrisi', subtitle: 'SNOMED CT Diet', path: '/satusehat/mapping-nutrition', icon: 'fa-sliders-h', colorClass: 'bg-info-soft text-info', category: 'Master' },
        { title: 'Patient', subtitle: 'Registrasi Pasien IHS', path: '/satusehat/patient', icon: 'fa-user-injured', colorClass: 'bg-warning-soft text-warning', category: 'Master' }
      ]
    }
  },
  computed: {
    isPeriodFiltered() {
      return this.selectedPeriod !== 'all'
    },
    encounterPercent() {
      return Math.min(100, this.calculatePercent(this.stats.encounter.success, this.stats.encounter.total))
    },
    allResourceCards() {
      const extraMap = {}
      for (const r of (this.stats.extra_resources || [])) {
        extraMap[r.key] = r.count || 0
      }
      return [
        { key: 'observation', label: 'Observations', count: this.stats.observation?.success || 0, sub: 'Vital Signs (TTV)', tag: 'TTV', route: '/satusehat/observation', icon: 'fa-heartbeat', colorClass: 'bg-success-soft text-success' },
        { key: 'condition', label: 'Conditions', count: this.stats.condition?.success || 0, sub: 'Diagnosa ICD-10', tag: 'ICD-10', route: '/satusehat/condition', icon: 'fa-diagnoses', colorClass: 'bg-info-soft text-info' },
        { key: 'procedure', label: 'Procedures', count: this.stats.procedure?.success || 0, sub: 'Tindakan ICD-9', tag: 'ICD-9', route: '/satusehat/procedure', icon: 'fa-clipboard-list', colorClass: 'bg-purple-soft text-purple' },
        { key: 'medreq', label: 'Med. Request', count: this.stats.medicationRequest?.success || 0, sub: 'Resep & Racikan', tag: 'KFA', route: '/satusehat/medication-request', icon: 'fa-pills', colorClass: 'bg-orange-soft' },
        { key: 'meddisp', label: 'Med. Dispense', count: extraMap.medication_dispense || 0, sub: 'Serah Terima Obat', tag: 'Farmasi', route: '/satusehat/medication-dispense', icon: 'fa-hand-holding-medical', colorClass: 'bg-success-soft text-success' },
        { key: 'obslab', label: 'Obs. Lab PK', count: extraMap.observation_lab || 0, sub: 'Hasil Lab PK', tag: 'Lab', route: '/satusehat/observation-lab', icon: 'fa-microscope', colorClass: 'bg-purple-soft text-purple' },
        { key: 'drlab', label: 'Diag. Report Lab', count: extraMap.diagnostic_report_lab || 0, sub: 'Report Lab PK', tag: 'Lab', route: '/satusehat/diagnosticreport-lab', icon: 'fa-file-medical', colorClass: 'bg-success-soft text-success' },
        { key: 'srrad', label: 'SR. Radiologi', count: extraMap.servicerequest_radiology || 0, sub: 'Order Radiologi', tag: 'Rad', route: '/satusehat/servicerequest-radiology', icon: 'fa-x-ray', colorClass: 'bg-primary-soft text-primary' },
        { key: 'careplan', label: 'CarePlan / RTL', count: extraMap.careplan || 0, sub: 'Rencana Tindak Lanjut', tag: 'Klinis', route: '/satusehat/encounter', icon: 'fa-notes-medical', colorClass: 'bg-info-soft text-info' },
        { key: 'allergy', label: 'Allergy', count: extraMap.allergy || 0, sub: 'AllergyIntolerance', tag: 'Klinis', route: '/satusehat/allergy', icon: 'fa-allergies', colorClass: 'bg-danger-soft text-danger' },
        { key: 'immunization', label: 'Immunization', count: extraMap.immunization || 0, sub: 'Vaksinasi', tag: 'Vaksin', route: '/satusehat/immunization', icon: 'fa-syringe', colorClass: 'bg-info-soft text-info', style: 'background-color: rgba(13, 148, 136, 0.12); color: #0d9488;' },
        { key: 'diet', label: 'Diet / Nutrition', count: extraMap.diet || 0, sub: 'Diet & Nutrisi', tag: 'Gizi', route: '/satusehat/diet', icon: 'fa-utensils', colorClass: 'bg-success-soft text-success' }
      ]
    },
    filteredRecentErrors() {
      const list = this.stats.errors?.recent || []
      const q = this.errorSearch.trim().toLowerCase()
      if (!q) return list
      return list.filter(e =>
        (e.no_rawat || '').toLowerCase().includes(q) ||
        (e.tipe_resource || '').toLowerCase().includes(q) ||
        (e.pesan_error || '').toLowerCase().includes(q)
      )
    },
    filteredQuickLinks() {
      const q = this.linkSearch.trim().toLowerCase()
      return this.quickLinks.filter(link => {
        const matchCat = this.selectedLinkCategory === 'Semua' || link.category === this.selectedLinkCategory
        const matchText = !q || link.title.toLowerCase().includes(q) || link.subtitle.toLowerCase().includes(q)
        return matchCat && matchText
      })
    }
  },
  mounted() {
    this.fetchStats()
  },
  methods: {
    selectPeriod(period) {
      this.selectedPeriod = period
      if (period !== 'custom') {
        this.customStartDate = ''
        this.customEndDate = ''
        this.fetchStats()
      }
    },
    onCustomDateChange() {
      if (this.customStartDate && this.customEndDate) {
        this.selectedPeriod = 'custom'
        this.fetchStats()
      }
    },
    async fetchStats() {
      this.loading = true
      try {
        const params = { period: this.selectedPeriod }
        if (this.selectedPeriod === 'custom' && this.customStartDate && this.customEndDate) {
          params.start_date = this.customStartDate
          params.end_date = this.customEndDate
        }
        const response = await satuSehatService.getDashboard(params)
        if (response.data && response.data.success) {
          this.stats = response.data.data
        }
      } catch (error) {
        console.error('Error fetching satusehat stats:', error)
      } finally {
        this.loading = false
      }
    },
    calculatePercent(success, total) {
      if (!total || total === 0) return 0
      return Math.round((success / total) * 100)
    },
    formatNumber(val) {
      return Number(val || 0).toLocaleString('id-ID')
    },
    formatErrorMessage(raw) {
      if (!raw) return '-'
      const trimmed = String(raw).trim()
      if (trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed)
          if (parsed?.issue?.[0]?.details?.text) {
            return parsed.issue[0].details.text
          }
          if (parsed?.issue?.[0]?.diagnostics) {
            return parsed.issue[0].diagnostics
          }
        } catch (_) {
          // fallback to raw text
        }
      }
      return trimmed
    },
    formatDateTime(val) {
      if (!val || val === '-') return '-'
      const d = new Date(val.replace(' ', 'T'))
      if (isNaN(d.getTime())) return val
      return d.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    },
    formatShortTime(val) {
      if (!val) return '-'
      const d = new Date(val.replace(' ', 'T'))
      if (isNaN(d.getTime())) return val
      return d.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      })
    }
  }
}
</script>

<style scoped>
.satusehat-dashboard-view {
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
  font-size: 1.35rem;
  letter-spacing: -0.02em;
}
.kpi-card {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.kpi-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 0.5rem 1.25rem rgba(15, 23, 42, 0.08) !important;
}
.bg-primary-soft { background-color: rgba(13, 110, 253, 0.1); }
.bg-success-soft { background-color: rgba(25, 135, 84, 0.1); }
.bg-info-soft { background-color: rgba(13, 202, 240, 0.12); }
.bg-purple-soft { background-color: rgba(111, 66, 193, 0.1); }
.text-purple { color: #6f42c1; }
.bg-orange-soft { background-color: rgba(253, 126, 20, 0.12); color: #fd7e14; }
.bg-danger-soft { background-color: rgba(220, 53, 69, 0.1); }
.bg-warning-soft { background-color: rgba(255, 193, 7, 0.15); }

.icon-box {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.icon-box-sm {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.extra-res-card {
  background-color: #ffffff;
  transition: all 0.2s ease;
}
.extra-res-card:hover {
  background-color: #f8fafc;
  border-color: #0d6efd !important;
  transform: translateY(-1px);
}
.quick-link-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid #e9ecef;
  background-color: #ffffff;
  transition: all 0.2s ease;
}
.quick-link-card:hover {
  border-color: #0d6efd;
  background-color: #f8fbff;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(13, 110, 253, 0.08);
}
.icon-box-xs {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  flex-shrink: 0;
}
.fs-9 { font-size: 0.7rem; }
.fs-8 { font-size: 0.75rem; }
.tracking-wider { letter-spacing: 0.05em; }
</style>
