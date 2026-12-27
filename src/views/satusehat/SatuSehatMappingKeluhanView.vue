<template>
  <div class="satusehat-mapping-keluhan-view">
    <!-- Header -->
    <div class="page-header d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
      <div>
        <h2 class="page-title mb-1 fw-bold text-slate-800">
          <i class="fas fa-tags text-primary me-2"></i>Mapping Keluhan SOAP → SNOMED-CT
        </h2>
        <p class="text-secondary small mb-0">
          Master kamus kata kunci keluhan SOAP / Resume Medis ke kode SNOMED-CT untuk Condition <code>chief-complaint</code> SATUSEHAT
        </p>
      </div>
      <button class="btn btn-sm btn-light border shadow-sm" @click="fetchMappingKeluhan" :disabled="loading">
        <i class="fas fa-sync-alt me-1" :class="{ 'fa-spin': loading }"></i> Refresh
      </button>
    </div>

    <!-- KPI Ringkas per Kategori -->
    <div class="row g-2 g-md-3 mb-4">
      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-primary-subtle text-primary"><i class="fas fa-list-check"></i></div>
          <div class="kpi-info">
            <span class="kpi-label">Total Rule Aktif</span>
            <div class="kpi-value text-slate-800">{{ mappingList.length }}</div>
            <span class="kpi-sub text-muted">Kamus SNOMED-CT RSIA</span>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-danger-subtle text-danger"><i class="fas fa-venus"></i></div>
          <div class="kpi-info">
            <span class="kpi-label">Obgyn &amp; Kebidanan</span>
            <div class="kpi-value text-danger">{{ countByKategori('Obgyn') }}</div>
            <span class="kpi-sub text-muted">Rule kehamilan &amp; nifas</span>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-info-subtle text-info"><i class="fas fa-baby"></i></div>
          <div class="kpi-info">
            <span class="kpi-label">Anak &amp; Neonatus</span>
            <div class="kpi-value text-info">{{ countByKategori('Anak') }}</div>
            <span class="kpi-sub text-muted">Rule pediatri &amp; bayi</span>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="kpi-card h-100">
          <div class="kpi-icon bg-warning-subtle text-warning-emphasis"><i class="fas fa-kit-medical"></i></div>
          <div class="kpi-info">
            <span class="kpi-label">IGD &amp; Umum</span>
            <div class="kpi-value text-warning-emphasis">{{ countByKategori('IGD') + countByKategori('Umum') }}</div>
            <span class="kpi-sub text-muted">IGD: {{ countByKategori('IGD') }} • Umum: {{ countByKategori('Umum') }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Live Tester -->
    <div class="card border-0 shadow-sm mb-3">
      <div class="card-body py-3">
        <div class="row g-2 align-items-end">
          <div class="col-md-6">
            <label class="form-label text-xs fw-bold text-uppercase text-muted mb-1">
              <i class="fas fa-flask text-primary me-1"></i>Uji Live Teks Keluhan SOAP
            </label>
            <input
              type="text"
              class="form-control form-control-sm"
              v-model="testText"
              placeholder="Contoh: kenceng-kenceng sejak subuh, keluar air ketuban..."
              @keyup.enter="runTestKeluhan"
            >
          </div>
          <div class="col-md-2">
            <button class="btn btn-sm btn-primary w-100" @click="runTestKeluhan" :disabled="!testText">
              <i class="fas fa-play me-1"></i> Uji SNOMED
            </button>
          </div>
          <div class="col-md-4" v-if="testResult">
            <div class="p-2 rounded border bg-light small">
              <span class="badge font-monospace me-1" :class="testResult.source === 'master_db' ? 'bg-success' : 'bg-secondary'">
                {{ testResult.code }}
              </span>
              <strong>{{ testResult.display }}</strong>
              <span v-if="testResult.matched_keyword" class="text-xs text-muted ms-1">(cocok: "{{ testResult.matched_keyword }}")</span>
              <span v-else class="text-xs text-warning-emphasis ms-1">(fallback — belum ada rule)</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Form Tambah / Edit -->
    <div class="card border-0 shadow-sm mb-3">
      <div class="card-header bg-white border-bottom py-2.5 d-flex justify-content-between align-items-center">
        <h6 class="m-0 fw-bold text-slate-800 small">
          <i class="fas me-1 text-primary" :class="mapForm.id ? 'fa-edit' : 'fa-plus-circle'"></i>
          {{ mapForm.id ? 'Edit Rule Mapping Keluhan' : 'Tambah Rule Mapping Keluhan Baru' }}
        </h6>
        <button v-if="mapForm.id" type="button" class="btn btn-xs btn-light border" @click="resetMapForm">
          Batal Edit
        </button>
      </div>
      <div class="card-body py-3">
        <form @submit.prevent="submitMappingKeluhan">
          <div class="row g-2 align-items-end">
            <div class="col-md-4">
              <label class="form-label text-xs fw-bold mb-1">Keyword Keluhan (pisah koma) <span class="text-danger">*</span></label>
              <input type="text" class="form-control form-control-sm" v-model="mapForm.keyword" placeholder="kenceng, kontraksi, inpartu" required>
            </div>
            <div class="col-md-2">
              <label class="form-label text-xs fw-bold mb-1">Kode SNOMED-CT <span class="text-danger">*</span></label>
              <input type="text" class="form-control form-control-sm font-monospace" v-model="mapForm.snomed_code" placeholder="289779005" required>
            </div>
            <div class="col-md-3">
              <label class="form-label text-xs fw-bold mb-1">Display SNOMED <span class="text-danger">*</span></label>
              <input type="text" class="form-control form-control-sm" v-model="mapForm.snomed_display" placeholder="Labor pain" required>
            </div>
            <div class="col-6 col-md-1">
              <label class="form-label text-xs fw-bold mb-1">Kategori</label>
              <select class="form-select form-select-sm" v-model="mapForm.kategori">
                <option value="Obgyn">Obgyn</option>
                <option value="Anak">Anak</option>
                <option value="IGD">IGD</option>
                <option value="Umum">Umum</option>
              </select>
            </div>
            <div class="col-6 col-md-1">
              <label class="form-label text-xs fw-bold mb-1" title="Angka lebih kecil dicek lebih dulu">Prioritas</label>
              <input type="number" class="form-control form-control-sm" v-model.number="mapForm.prioritas" min="1" max="999">
            </div>
            <div class="col-12 col-md-1">
              <button type="submit" class="btn btn-sm btn-success w-100 fw-semibold" :disabled="savingMap">
                <span v-if="savingMap" class="spinner-border spinner-border-sm"></span>
                <template v-else><i class="fas fa-save me-1"></i>Simpan</template>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <!-- Filter & Table -->
    <div class="card border-0 shadow-sm">
      <div class="card-header bg-white border-bottom py-2.5 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="d-flex flex-wrap gap-2 align-items-center">
          <select class="form-select form-select-sm" style="width: auto;" v-model="mapFilters.kategori" @change="fetchMappingKeluhan">
            <option value="">Semua Kategori</option>
            <option value="Obgyn">Obgyn</option>
            <option value="Anak">Anak</option>
            <option value="IGD">IGD</option>
            <option value="Umum">Umum</option>
          </select>
          <input
            type="text"
            class="form-control form-control-sm"
            style="min-width: 260px;"
            v-model="mapFilters.keyword"
            placeholder="Cari keyword / kode SNOMED / display..."
            @keyup.enter="fetchMappingKeluhan"
          >
          <button class="btn btn-sm btn-primary" @click="fetchMappingKeluhan">
            <i class="fas fa-search me-1"></i> Cari
          </button>
        </div>
        <span class="text-xs text-muted">Menampilkan <strong>{{ mappingList.length }}</strong> rule (urut prioritas kecil → besar)</span>
      </div>
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover table-custom align-middle mb-0">
            <thead>
              <tr>
                <th class="ps-3" style="width: 75px;">Prioritas</th>
                <th style="width: 110px;">Kategori</th>
                <th>Keyword Keluhan (SOAP / Resume)</th>
                <th style="width: 150px;">Kode SNOMED-CT</th>
                <th>Display SNOMED</th>
                <th class="text-center pe-3" style="width: 110px;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="6" class="text-center py-5">
                  <div class="spinner-border text-primary" role="status"></div>
                </td>
              </tr>
              <tr v-else-if="!mappingList.length">
                <td colspan="6" class="text-center py-5 text-muted">Tidak ada data mapping keluhan.</td>
              </tr>
              <tr v-for="m in mappingList" :key="m.id" v-else>
                <td class="ps-3 fw-bold text-muted">#{{ m.prioritas }}</td>
                <td><span class="badge" :class="kategoriBadgeClass(m.kategori)">{{ m.kategori }}</span></td>
                <td class="fw-semibold text-dark">{{ m.keyword }}</td>
                <td><span class="badge bg-primary-subtle text-primary border font-monospace">{{ m.snomed_code }}</span></td>
                <td class="text-dark">{{ m.snomed_display }}</td>
                <td class="text-center pe-3">
                  <button class="btn btn-sm btn-light border rounded-pill px-2 me-1" @click="editMapping(m)" title="Edit">
                    <i class="fas fa-edit text-primary"></i>
                  </button>
                  <button class="btn btn-sm btn-light border rounded-pill px-2" @click="removeMapping(m)" title="Hapus">
                    <i class="fas fa-trash-alt text-danger"></i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import satuSehatService from '@/services/satuSehatService'
import Swal from 'sweetalert2'

export default {
  name: 'SatuSehatMappingKeluhanView',
  data() {
    return {
      loading: false,
      savingMap: false,
      mappingList: [],
      mapFilters: { kategori: '', keyword: '' },
      mapForm: { id: null, keyword: '', snomed_code: '', snomed_display: '', kategori: 'Obgyn', prioritas: 10, is_active: true },
      testText: '',
      testResult: null
    }
  },
  mounted() {
    this.fetchMappingKeluhan()
  },
  methods: {
    countByKategori(kat) {
      return this.mappingList.filter(m => m.kategori === kat).length
    },
    kategoriBadgeClass(kat) {
      if (kat === 'Obgyn') return 'bg-danger-subtle text-danger border'
      if (kat === 'Anak') return 'bg-info-subtle text-info border'
      if (kat === 'IGD') return 'bg-warning-subtle text-warning-emphasis border'
      return 'bg-light text-secondary border'
    },
    resetMapForm() {
      this.mapForm = { id: null, keyword: '', snomed_code: '', snomed_display: '', kategori: 'Obgyn', prioritas: 10, is_active: true }
    },
    async fetchMappingKeluhan() {
      this.loading = true
      try {
        const res = await satuSehatService.getMappingKeluhan({
          kategori: this.mapFilters.kategori || undefined,
          keyword: this.mapFilters.keyword || undefined
        })
        if (res.data?.success) {
          this.mappingList = res.data.data || []
        }
      } catch (err) {
        console.error('Fetch mapping keluhan error:', err)
      } finally {
        this.loading = false
      }
    },
    editMapping(m) {
      this.mapForm = {
        id: m.id,
        keyword: m.keyword,
        snomed_code: m.snomed_code,
        snomed_display: m.snomed_display,
        kategori: m.kategori || 'Umum',
        prioritas: Number(m.prioritas || 10),
        is_active: Boolean(m.is_active)
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    async submitMappingKeluhan() {
      this.savingMap = true
      try {
        const res = await satuSehatService.saveMappingKeluhan(this.mapForm)
        if (res.data?.success) {
          Swal.fire({ icon: 'success', title: 'Mapping tersimpan', timer: 1300, showConfirmButton: false, toast: true, position: 'top-end' })
          this.resetMapForm()
          await this.fetchMappingKeluhan()
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.savingMap = false
      }
    },
    async removeMapping(m) {
      const c = await Swal.fire({
        icon: 'warning',
        title: 'Hapus rule mapping?',
        text: `${m.keyword} → ${m.snomed_code} (${m.snomed_display})`,
        showCancelButton: true,
        confirmButtonColor: '#dc2626',
        confirmButtonText: 'Hapus',
        cancelButtonText: 'Batal'
      })
      if (!c.isConfirmed) return
      try {
        await satuSehatService.deleteMappingKeluhan(m.id)
        await this.fetchMappingKeluhan()
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      }
    },
    async runTestKeluhan() {
      if (!this.testText) return
      try {
        const res = await satuSehatService.testMappingKeluhan(this.testText)
        if (res.data?.success) {
          this.testResult = res.data.data
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      }
    }
  }
}
</script>

<style scoped>
.text-slate-800 { color: #1e293b; }
.text-xs { font-size: 0.75rem; }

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
.kpi-info { min-width: 0; flex: 1; display: flex; flex-direction: column; }
.kpi-label { font-size: 0.72rem; font-weight: 600; text-transform: uppercase; color: #64748b; }
.kpi-value { font-size: 1.4rem; font-weight: 700; line-height: 1.2; }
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
</style>
