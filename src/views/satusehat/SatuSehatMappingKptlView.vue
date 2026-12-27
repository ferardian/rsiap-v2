<template>
  <div class="kptl-page">
    <!-- Header -->
    <div class="header-card">
      <div class="header-left">
        <div class="header-icon">
          <i class="fas fa-file-invoice-dollar"></i>
        </div>
        <div>
          <h2 class="page-title">Mapping KPTL v2.0 — Tindakan &amp; Layanan RSIA</h2>
          <p class="page-subtitle">
            Pemetaan master tindakan &amp; kamar SIMRS ke <code>CodeSystem/kptl</code> Kemenkes v2.0 untuk kebutuhan <code>ChargeItem</code> Klaim SATUSEHAT
          </p>
        </div>
      </div>
      <div class="header-right">
        <div class="overall-box">
          <div class="d-flex justify-content-between extra-small fw-semibold mb-1">
            <span>Progress Keseluruhan ({{ overall.mapped }} / {{ overall.total_aktif }} aktif)</span>
            <span class="text-primary">{{ overall.progress_pct }}%</span>
          </div>
          <div class="progress" style="height: 7px; width: 220px;">
            <div class="progress-bar bg-primary" :style="{ width: overall.progress_pct + '%' }"></div>
          </div>
        </div>
        <button class="btn btn-outline-secondary btn-sm" @click="refreshAll" :disabled="loading">
          <i class="fas fa-sync-alt" :class="{ 'fa-spin': loading }"></i> Refresh
        </button>
      </div>
    </div>

    <!-- Source Tabs -->
    <div class="tabs-bar">
      <button
        v-for="tab in sourceTabs"
        :key="tab.key"
        class="tab-btn"
        :class="{ active: activeTab === tab.key }"
        @click="switchTab(tab.key)"
      >
        <i :class="tab.icon" class="me-1"></i>
        <span>{{ tab.label }}</span>
        <span v-if="sourcesSummary[tab.key]" class="tab-count">
          {{ sourcesSummary[tab.key].mapped }}/{{ sourcesSummary[tab.key].total_aktif }}
        </span>
      </button>

      <button
        class="tab-btn tab-catalog"
        :class="{ active: activeTab === 'catalog' }"
        @click="switchTab('catalog')"
      >
        <i class="fas fa-book-medical me-1"></i>
        <span>Katalog KPTL v2.0</span>
        <span class="tab-count">{{ refKptl.aktif }}</span>
      </button>
    </div>

    <!-- TAB 1..6: MAPPING MASTER RSIA -->
    <template v-if="activeTab !== 'catalog'">
      <!-- Mini KPI Bar for active source -->
      <div class="mini-kpi-row" v-if="currentSummary">
        <div class="mini-kpi">
          <span class="mk-label">Total Aktif</span>
          <span class="mk-val text-dark">{{ currentSummary.total_aktif }}</span>
        </div>
        <div class="mini-kpi">
          <span class="mk-label">Sudah Terpetakan</span>
          <span class="mk-val text-success">{{ currentSummary.mapped }} ({{ currentSummary.progress_pct }}%)</span>
        </div>
        <div class="mini-kpi">
          <span class="mk-label">Belum Dimapping</span>
          <span class="mk-val text-danger">{{ currentSummary.unmapped }}</span>
        </div>
        <div class="mini-kpi">
          <span class="mk-label">Draft (Perlu Verifikasi)</span>
          <span class="mk-val text-warning-emphasis">{{ currentSummary.draft }}</span>
        </div>
        <div class="mini-kpi">
          <span class="mk-label">Non-KPTL (Text Saja)</span>
          <span class="mk-val text-secondary">{{ currentSummary.non_kptl }}</span>
        </div>
      </div>

      <!-- Filter & Batch Action Bar -->
      <div class="filter-card">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <div class="input-group input-group-sm" style="width: 260px;">
              <input
                type="text"
                v-model="filters.keyword"
                class="form-control"
                placeholder="Cari kode / nama tindakan / KPTL..."
                @keyup.enter="resetAndFetch"
              />
              <button class="btn btn-primary" @click="resetAndFetch">
                <i class="fas fa-search"></i>
              </button>
            </div>

            <select v-model="filters.status" class="form-select form-select-sm" style="width: 205px;" @change="resetAndFetch">
              <option value="all">Semua Status</option>
              <option value="unmapped">Belum Dimapping</option>
              <option value="mapped">Sudah Dimapping</option>
              <option value="draft">Draft (Perlu Verifikasi)</option>
              <option value="non_kptl">Non-KPTL (Text Saja)</option>
              <option value="inactive_kptl">Kode KPTL Tidak Aktif</option>
            </select>

            <label class="form-check form-switch mb-0 ms-1 small d-flex align-items-center gap-1">
              <input class="form-check-input" type="checkbox" v-model="filters.aktif_only" @change="resetAndFetch" />
              <span>Hanya Aktif</span>
            </label>
          </div>

          <div class="d-flex flex-wrap align-items-center gap-2">
            <button
              v-if="selectedItems.length > 0"
              class="btn btn-primary btn-sm"
              @click="openBulkMapModal"
            >
              <i class="fas fa-layer-group me-1"></i>
              Map Massal ({{ selectedItems.length }} dipilih)
            </button>

            <button
              v-if="currentSummary && currentSummary.draft > 0"
              class="btn btn-outline-success btn-sm"
              @click="verifyAllDrafts"
              :disabled="verifyingAll"
            >
              <i class="fas fa-check-double me-1"></i>
              Verifikasi Semua Draft ({{ currentSummary.draft }})
            </button>

            <button
              class="btn btn-outline-primary btn-sm"
              @click="runAutoSuggestBatch"
              :disabled="autoSuggesting"
            >
              <i class="fas fa-magic me-1" :class="{ 'fa-spin': autoSuggesting }"></i>
              {{ autoSuggesting ? 'Mencocokkan...' : 'Auto-Suggest Batch' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="table-card">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th style="width: 36px;">
                  <input type="checkbox" class="form-check-input" :checked="allPageSelected" @change="toggleSelectAll" />
                </th>
                <th style="width: 130px;">Kode RS</th>
                <th>Nama Tindakan / Layanan RSIA</th>
                <th style="width: 120px;" class="text-end" v-if="activeTab !== 'bangsal'">Tarif RS</th>
                <th>Mapping KPTL v2.0</th>
                <th style="width: 145px;" class="text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td :colspan="activeTab === 'bangsal' ? 5 : 6" class="text-center py-5 text-muted">
                  <i class="fas fa-spinner fa-spin me-2"></i> Memuat daftar master tindakan...
                </td>
              </tr>
              <tr v-else-if="rows.length === 0">
                <td :colspan="activeTab === 'bangsal' ? 5 : 6" class="text-center py-5 text-muted">
                  Tidak ada data yang cocok dengan filter saat ini.
                </td>
              </tr>
              <tr v-for="row in rows" :key="row.kode_tindakan">
                <td>
                  <input
                    type="checkbox"
                    class="form-check-input"
                    :checked="isSelected(row.kode_tindakan)"
                    @change="toggleSelectRow(row)"
                  />
                </td>
                <td>
                  <code class="fw-bold text-primary">{{ row.kode_tindakan }}</code>
                  <div v-if="row.status_aktif !== '1'" class="badge bg-secondary-subtle text-secondary extra-small d-block mt-1">
                    Non-Aktif
                  </div>
                </td>
                <td>
                  <div class="fw-semibold text-dark">{{ row.nama_tindakan }}</div>
                </td>
                <td class="text-end small text-muted" v-if="activeTab !== 'bangsal'">
                  {{ formatRupiah(row.tarif) }}
                </td>
                <td>
                  <template v-if="row.mapping_id">
                    <div v-if="row.is_non_kptl == 1" class="d-flex align-items-center gap-2">
                      <span class="badge bg-secondary-subtle text-secondary border">
                        <i class="fas fa-ban me-1"></i> Non-KPTL (Kirim Text Saja)
                      </span>
                    </div>
                    <div v-else>
                      <div class="d-flex align-items-center flex-wrap gap-1">
                        <code class="kptl-code-pill">{{ row.kode_kptl }}</code>
                        <span v-if="row.is_verified == 1" class="badge bg-success-subtle text-success border border-success-subtle extra-small">
                          <i class="fas fa-check-circle me-1"></i>Terverifikasi
                        </span>
                        <span v-else class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle extra-small">
                          <i class="fas fa-clock me-1"></i>Draft Auto
                        </span>
                        <span v-if="row.kptl_status === 'Tidak Aktif'" class="badge bg-danger text-white extra-small">
                          Kode KPTL Tidak Aktif
                        </span>
                      </div>
                      <div class="small text-dark mt-1">{{ row.display_kptl }}</div>
                      <div class="extra-small text-muted" v-if="row.mapped_by">
                        Oleh: {{ row.mapped_by }} &bull; {{ row.kptl_version || 'v2.0' }}
                      </div>
                    </div>
                  </template>
                  <template v-else>
                    <span class="badge bg-light text-muted border">Belum Dimapping</span>
                  </template>
                </td>
                <td class="text-end">
                  <div class="d-inline-flex gap-1">
                    <button
                      v-if="row.mapping_id && row.is_verified == 0"
                      class="btn btn-success btn-xs"
                      @click="verifySingle(row)"
                      title="Setujui & Verifikasi Draft"
                    >
                      <i class="fas fa-check"></i>
                    </button>
                    <button
                      class="btn btn-xs"
                      :class="row.mapping_id ? 'btn-outline-primary' : 'btn-primary'"
                      @click="openMapModal(row)"
                    >
                      <i class="fas" :class="row.mapping_id ? 'fa-edit' : 'fa-link'"></i>
                      {{ row.mapping_id ? 'Ubah' : 'Map' }}
                    </button>
                    <button
                      v-if="row.mapping_id"
                      class="btn btn-outline-danger btn-xs"
                      @click="deleteMapping(row)"
                      title="Hapus Mapping"
                    >
                      <i class="fas fa-trash"></i>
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
            Halaman {{ pagination.current_page }} dari {{ pagination.last_page }} (Total {{ pagination.total }} data)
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
    </template>

    <!-- TAB 7: KATALOG REFERENSI KPTL v2.0 -->
    <template v-else>
      <div class="filter-card">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="input-group input-group-sm" style="width: 320px;">
            <input
              type="text"
              v-model="catalogFilters.keyword"
              class="form-control"
              placeholder="Cari kode KPTL, nama layanan, display..."
              @keyup.enter="resetAndFetchCatalog"
            />
            <button class="btn btn-primary" @click="resetAndFetchCatalog">
              <i class="fas fa-search"></i>
            </button>
          </div>
          <select v-model="catalogFilters.kategori" class="form-select form-select-sm" style="width: 170px;" @change="resetAndFetchCatalog">
            <option value="">Semua Kategori</option>
            <option value="tindakan">Tindakan &amp; Pemeriksaan</option>
            <option value="kamar">Layanan Kamar</option>
          </select>
          <label class="form-check form-switch mb-0 ms-1 small d-flex align-items-center gap-1">
            <input class="form-check-input" type="checkbox" v-model="catalogFilters.aktif_only" @change="resetAndFetchCatalog" />
            <span>Hanya Kode Aktif</span>
          </label>
          <div class="ms-auto small text-muted">
            Total Referensi: <strong>{{ refKptl.total }}</strong> (Aktif: <strong class="text-success">{{ refKptl.aktif }}</strong>, Tidak Aktif: <strong class="text-danger">{{ refKptl.tidak_aktif }}</strong>)
          </div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th style="width: 180px;">Kode KPTL</th>
                <th>Nama Layanan</th>
                <th>Display FHIR</th>
                <th style="width: 90px;">Kategori</th>
                <th style="width: 80px;">Versi</th>
                <th style="width: 100px;">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="catalogLoading">
                <td colspan="6" class="text-center py-5 text-muted">
                  <i class="fas fa-spinner fa-spin me-2"></i> Memuat katalog KPTL v2.0...
                </td>
              </tr>
              <tr v-for="refItem in catalogRows" :key="refItem.id">
                <td><code class="kptl-code-pill">{{ refItem.kode_kptl }}</code></td>
                <td class="small fw-semibold">{{ refItem.nama_layanan }}</td>
                <td class="small text-muted">{{ refItem.display }}</td>
                <td>
                  <span class="badge" :class="refItem.kategori === 'kamar' ? 'bg-info-subtle text-info-emphasis' : 'bg-light text-dark border'">
                    {{ refItem.kategori }}
                  </span>
                </td>
                <td class="extra-small text-muted">{{ refItem.version }}</td>
                <td>
                  <span class="badge" :class="refItem.status === 'Aktif' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'">
                    {{ refItem.status }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="catalogPagination.last_page > 1" class="pagination-bar">
          <div class="text-muted small">
            Halaman {{ catalogPagination.current_page }} dari {{ catalogPagination.last_page }} (Total {{ catalogPagination.total }} kode)
          </div>
          <div class="d-flex gap-1">
            <button class="btn btn-outline-secondary btn-xs" :disabled="catalogPagination.current_page <= 1" @click="changeCatalogPage(catalogPagination.current_page - 1)">
              &laquo; Prev
            </button>
            <button class="btn btn-outline-secondary btn-xs" :disabled="catalogPagination.current_page >= catalogPagination.last_page" @click="changeCatalogPage(catalogPagination.current_page + 1)">
              Next &raquo;
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- MODAL SMART MAPPING KPTL -->
    <div v-if="mapModal.show" class="modal-backdrop-custom" @click.self="mapModal.show = false">
      <div class="modal-dialog-custom">
        <div class="modal-header-custom">
          <div>
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-link text-primary me-2"></i>
              {{ mapModal.isBulk ? `Mapping Massal (${mapModal.bulkItems.length} Tindakan)` : 'Mapping Tindakan ke KPTL v2.0' }}
            </h5>
            <div class="small text-muted mt-1" v-if="!mapModal.isBulk">
              <code>{{ mapModal.target.kode_tindakan }}</code> &mdash;
              <strong class="text-dark">{{ mapModal.target.nama_tindakan }}</strong>
            </div>
            <div class="small text-muted mt-1" v-else>
              Semua {{ mapModal.bulkItems.length }} item terpilih pada <strong>{{ activeTabLabel }}</strong> akan dipetakan ke 1 kode KPTL yang sama.
            </div>
          </div>
          <button class="btn-close-custom" @click="mapModal.show = false">&times;</button>
        </div>

        <div class="modal-body-custom">
          <!-- Selected KPTL Preview -->
          <div class="selected-banner mb-3" :class="mapModal.isNonKptl ? 'banner-neutral' : (mapModal.selectedKptl ? 'banner-ok' : 'banner-empty')">
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div>
                <div class="extra-small fw-bold text-uppercase text-muted">Pilihan KPTL Saat Ini</div>
                <template v-if="mapModal.isNonKptl">
                  <div class="fw-bold text-secondary">Non-KPTL — Kirim <code>code.text</code> saja tanpa kode KPTL</div>
                </template>
                <template v-else-if="mapModal.selectedKptl">
                  <div class="fw-bold text-dark">
                    <code class="kptl-code-pill me-1">{{ mapModal.selectedKptl.kode_kptl }}</code>
                    {{ mapModal.selectedKptl.display }}
                  </div>
                </template>
                <template v-else>
                  <div class="text-muted small fst-italic">Belum ada kode KPTL yang dipilih. Klik rekomendasi di bawah atau cari manual.</div>
                </template>
              </div>
              <label class="form-check form-switch mb-0 small fw-semibold">
                <input class="form-check-input" type="checkbox" v-model="mapModal.isNonKptl" />
                <span>Tandai Non-KPTL</span>
              </label>
            </div>
          </div>

          <template v-if="!mapModal.isNonKptl">
            <!-- Top Auto-Suggestions -->
            <div v-if="!mapModal.isBulk" class="mb-3">
              <div class="section-label">
                <i class="fas fa-sparkles text-warning me-1"></i>
                Rekomendasi Otomatis KPTL Aktif (Berdasarkan Kemiripan Nama)
              </div>
              <div v-if="mapModal.loadingSuggest" class="text-muted small py-2">
                <i class="fas fa-spinner fa-spin me-1"></i> Mencari rekomendasi KPTL terbaik...
              </div>
              <div v-else-if="mapModal.suggestions.length === 0" class="text-muted small py-2 fst-italic">
                Tidak ada rekomendasi otomatis yang cocok. Silakan gunakan pencarian manual di bawah.
              </div>
              <div v-else class="suggest-list">
                <div
                  v-for="sug in mapModal.suggestions"
                  :key="sug.kode_kptl"
                  class="suggest-item"
                  :class="{ chosen: mapModal.selectedKptl?.kode_kptl === sug.kode_kptl }"
                  @click="selectKptlCandidate(sug)"
                >
                  <div class="flex-grow-1">
                    <div class="d-flex align-items-center gap-2">
                      <code class="kptl-code-pill">{{ sug.kode_kptl }}</code>
                      <span class="fw-semibold small text-dark">{{ sug.nama_layanan }}</span>
                    </div>
                    <div class="extra-small text-muted mt-1">{{ sug.display }}</div>
                  </div>
                  <div class="text-end ms-2">
                    <span class="badge" :class="sug.score_pct >= 75 ? 'bg-success' : (sug.score_pct >= 50 ? 'bg-primary' : 'bg-secondary')">
                      {{ sug.score_pct }}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Manual Search KPTL -->
            <div>
              <div class="section-label">
                <i class="fas fa-search text-primary me-1"></i>
                Cari Manual di Katalog KPTL v2.0 ({{ activeTab === 'bangsal' ? 'Kategori Kamar' : 'Kategori Tindakan' }})
              </div>
              <div class="input-group input-group-sm mb-2">
                <input
                  type="text"
                  v-model="mapModal.searchQuery"
                  class="form-control"
                  placeholder="Ketik kata kunci (contoh: sectio, ultrasonografi, darah, konsultasi, kamar)..."
                  @input="debouncedSearchRef"
                />
                <button class="btn btn-outline-primary" @click="searchRefInModal">
                  <i class="fas fa-search"></i> Cari
                </button>
              </div>

              <div v-if="mapModal.searchingRef" class="text-muted small py-2">
                <i class="fas fa-spinner fa-spin me-1"></i> Mencari di 14.545+ kode KPTL...
              </div>
              <div v-else-if="mapModal.searchResults.length > 0" class="suggest-list" style="max-height: 230px;">
                <div
                  v-for="refItem in mapModal.searchResults"
                  :key="refItem.kode_kptl"
                  class="suggest-item"
                  :class="{ chosen: mapModal.selectedKptl?.kode_kptl === refItem.kode_kptl }"
                  @click="selectKptlCandidate(refItem)"
                >
                  <div class="flex-grow-1">
                    <div class="d-flex align-items-center gap-2">
                      <code class="kptl-code-pill">{{ refItem.kode_kptl }}</code>
                      <span class="fw-semibold small text-dark">{{ refItem.nama_layanan }}</span>
                    </div>
                    <div class="extra-small text-muted mt-1">{{ refItem.display }}</div>
                  </div>
                  <span class="badge bg-light text-muted border extra-small">{{ refItem.version }}</span>
                </div>
              </div>
            </div>
          </template>
        </div>

        <div class="modal-footer-custom">
          <button class="btn btn-secondary btn-sm" @click="mapModal.show = false">Batal</button>
          <button
            class="btn btn-primary btn-sm"
            @click="saveMapping"
            :disabled="mapModal.saving || (!mapModal.isNonKptl && !mapModal.selectedKptl)"
          >
            <i class="fas" :class="mapModal.saving ? 'fa-spinner fa-spin' : 'fa-save'"></i>
            Simpan Mapping
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import Swal from 'sweetalert2'
import satuSehatService from '@/services/satuSehatService'

const sourceTabs = [
  { key: 'jns_perawatan', label: 'Ralan / IGD', icon: 'fas fa-stethoscope' },
  { key: 'jns_perawatan_inap', label: 'Rawat Inap', icon: 'fas fa-procedures' },
  { key: 'jns_perawatan_lab', label: 'Laboratorium', icon: 'fas fa-vials' },
  { key: 'jns_perawatan_radiologi', label: 'Radiologi', icon: 'fas fa-x-ray' },
  { key: 'paket_operasi', label: 'Operasi / VK', icon: 'fas fa-scalpel-path' },
  { key: 'bangsal', label: 'Kamar / Bangsal', icon: 'fas fa-bed' },
]

const activeTab = ref('jns_perawatan')
const loading = ref(false)
const autoSuggesting = ref(false)
const verifyingAll = ref(false)
const rows = ref([])
const selectedItems = ref([])

const overall = reactive({ total_aktif: 0, mapped: 0, unmapped: 0, draft: 0, progress_pct: 0 })
const refKptl = reactive({ total: 0, aktif: 0, tidak_aktif: 0, kamar: 0 })
const sourcesSummary = reactive({})

const filters = reactive({
  keyword: '',
  status: 'all',
  aktif_only: true,
  page: 1,
  per_page: 25,
})

const pagination = reactive({ current_page: 1, last_page: 1, total: 0 })

// Catalog tab state
const catalogLoading = ref(false)
const catalogRows = ref([])
const catalogFilters = reactive({ keyword: '', kategori: '', aktif_only: true, page: 1, per_page: 30 })
const catalogPagination = reactive({ current_page: 1, last_page: 1, total: 0 })

// Smart Mapping Modal state
const mapModal = reactive({
  show: false,
  isBulk: false,
  target: {},
  bulkItems: [],
  isNonKptl: false,
  selectedKptl: null,
  suggestions: [],
  loadingSuggest: false,
  searchQuery: '',
  searchResults: [],
  searchingRef: false,
  saving: false,
})

const currentSummary = computed(() => sourcesSummary[activeTab.value] || null)
const activeTabLabel = computed(() => sourceTabs.find((t) => t.key === activeTab.value)?.label || activeTab.value)

const allPageSelected = computed(() => {
  if (rows.value.length === 0) return false
  return rows.value.every((r) => selectedItems.value.some((s) => s.kode_tindakan === r.kode_tindakan))
})

const formatRupiah = (val) => {
  const num = Number(val || 0)
  return 'Rp ' + num.toLocaleString('id-ID')
}

const isSelected = (kode) => selectedItems.value.some((s) => s.kode_tindakan === kode)

const toggleSelectRow = (row) => {
  const idx = selectedItems.value.findIndex((s) => s.kode_tindakan === row.kode_tindakan)
  if (idx >= 0) {
    selectedItems.value.splice(idx, 1)
  } else {
    selectedItems.value.push({ kode_tindakan: row.kode_tindakan, nama_tindakan: row.nama_tindakan })
  }
}

const toggleSelectAll = (e) => {
  if (e.target.checked) {
    rows.value.forEach((r) => {
      if (!isSelected(r.kode_tindakan)) {
        selectedItems.value.push({ kode_tindakan: r.kode_tindakan, nama_tindakan: r.nama_tindakan })
      }
    })
  } else {
    const pageCodes = new Set(rows.value.map((r) => r.kode_tindakan))
    selectedItems.value = selectedItems.value.filter((s) => !pageCodes.has(s.kode_tindakan))
  }
}

const fetchSummary = async () => {
  try {
    const res = await satuSehatService.getKptlSummary()
    if (res.data?.success) {
      Object.assign(overall, res.data.overall || {})
      Object.assign(refKptl, res.data.ref_kptl || {})
      Object.assign(sourcesSummary, res.data.sources || {})
    }
  } catch (err) {
    console.error(err)
  }
}

const fetchRows = async () => {
  loading.value = true
  try {
    const res = await satuSehatService.getKptlMappings({
      sumber: activeTab.value,
      keyword: filters.keyword,
      status: filters.status,
      aktif_only: filters.aktif_only ? '1' : '0',
      page: filters.page,
      per_page: filters.per_page,
    })
    if (res.data?.success) {
      rows.value = res.data.data?.data || []
      pagination.current_page = res.data.data?.current_page || 1
      pagination.last_page = res.data.data?.last_page || 1
      pagination.total = res.data.data?.total || 0
    }
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal memuat daftar tindakan', 'error')
  } finally {
    loading.value = false
  }
}

const fetchCatalog = async () => {
  catalogLoading.value = true
  try {
    const res = await satuSehatService.searchKptlRef({
      keyword: catalogFilters.keyword,
      kategori: catalogFilters.kategori,
      aktif_only: catalogFilters.aktif_only ? '1' : '0',
      page: catalogFilters.page,
      per_page: catalogFilters.per_page,
    })
    if (res.data?.success) {
      catalogRows.value = res.data.data?.data || []
      catalogPagination.current_page = res.data.data?.current_page || 1
      catalogPagination.last_page = res.data.data?.last_page || 1
      catalogPagination.total = res.data.data?.total || 0
    }
  } catch (err) {
    console.error(err)
  } finally {
    catalogLoading.value = false
  }
}

const switchTab = (key) => {
  activeTab.value = key
  selectedItems.value = []
  if (key === 'catalog') {
    catalogFilters.page = 1
    fetchCatalog()
  } else {
    filters.page = 1
    fetchRows()
  }
}

const resetAndFetch = () => {
  filters.page = 1
  fetchRows()
}

const changePage = (p) => {
  filters.page = p
  fetchRows()
}

const resetAndFetchCatalog = () => {
  catalogFilters.page = 1
  fetchCatalog()
}

const changeCatalogPage = (p) => {
  catalogFilters.page = p
  fetchCatalog()
}

const refreshAll = () => {
  fetchSummary()
  if (activeTab.value === 'catalog') fetchCatalog()
  else fetchRows()
}

// Modal logic
const openMapModal = async (row) => {
  mapModal.show = true
  mapModal.isBulk = false
  mapModal.target = row
  mapModal.bulkItems = []
  mapModal.isNonKptl = row.is_non_kptl == 1
  mapModal.selectedKptl = row.kode_kptl ? { kode_kptl: row.kode_kptl, display: row.display_kptl } : null
  mapModal.suggestions = []
  mapModal.searchQuery = ''
  mapModal.searchResults = []
  mapModal.loadingSuggest = true

  try {
    const res = await satuSehatService.suggestKptl(row.nama_tindakan, activeTab.value)
    if (res.data?.success) {
      mapModal.suggestions = res.data.data || []
    }
  } catch (err) {
    console.error(err)
  } finally {
    mapModal.loadingSuggest = false
  }

  // Untuk kamar, langsung tampilkan semua 23 kode kamar di pencarian manual
  if (activeTab.value === 'bangsal') {
    searchRefInModal()
  }
}

const openBulkMapModal = () => {
  mapModal.show = true
  mapModal.isBulk = true
  mapModal.target = {}
  mapModal.bulkItems = [...selectedItems.value]
  mapModal.isNonKptl = false
  mapModal.selectedKptl = null
  mapModal.suggestions = []
  mapModal.searchQuery = ''
  mapModal.searchResults = []
  searchRefInModal()
}

const selectKptlCandidate = (cand) => {
  mapModal.selectedKptl = {
    kode_kptl: cand.kode_kptl,
    display: cand.display || cand.nama_layanan,
  }
}

let searchTimer = null
const debouncedSearchRef = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(searchRefInModal, 320)
}

const searchRefInModal = async () => {
  mapModal.searchingRef = true
  try {
    const res = await satuSehatService.searchKptlRef({
      keyword: mapModal.searchQuery,
      kategori: activeTab.value === 'bangsal' ? 'kamar' : 'tindakan',
      aktif_only: '1',
      per_page: 25,
    })
    if (res.data?.success) {
      mapModal.searchResults = res.data.data?.data || []
    }
  } catch (err) {
    console.error(err)
  } finally {
    mapModal.searchingRef = false
  }
}

const saveMapping = async () => {
  mapModal.saving = true
  try {
    const payload = {
      sumber_tabel: activeTab.value,
      is_non_kptl: mapModal.isNonKptl,
      is_verified: true,
      kode_kptl: mapModal.isNonKptl ? null : mapModal.selectedKptl?.kode_kptl,
      display_kptl: mapModal.isNonKptl ? null : mapModal.selectedKptl?.display,
    }

    if (mapModal.isBulk) {
      payload.items = mapModal.bulkItems
    } else {
      payload.kode_tindakan = mapModal.target.kode_tindakan
      payload.nama_tindakan = mapModal.target.nama_tindakan
    }

    const res = await satuSehatService.saveKptlMapping(payload)
    if (res.data?.success) {
      mapModal.show = false
      selectedItems.value = []
      Swal.fire({
        icon: 'success',
        title: 'Tersimpan',
        text: res.data.message,
        timer: 1500,
        showConfirmButton: false,
      })
      refreshAll()
    }
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal menyimpan mapping', 'error')
  } finally {
    mapModal.saving = false
  }
}

const verifySingle = async (row) => {
  try {
    const res = await satuSehatService.verifyKptlMapping({ id: row.mapping_id })
    if (res.data?.success) {
      refreshAll()
    }
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal verifikasi', 'error')
  }
}

const verifyAllDrafts = async () => {
  const conf = await Swal.fire({
    title: 'Verifikasi Semua Draft?',
    text: `Semua draft auto-suggest pada tab ${activeTabLabel.value} akan ditandai sebagai Terverifikasi.`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Ya, Verifikasi',
    cancelButtonText: 'Batal',
  })
  if (!conf.isConfirmed) return

  verifyingAll.value = true
  try {
    const res = await satuSehatService.verifyKptlMapping({ sumber_tabel: activeTab.value })
    Swal.fire('Berhasil', res.data?.message || 'Terverifikasi', 'success')
    refreshAll()
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal verifikasi massal', 'error')
  } finally {
    verifyingAll.value = false
  }
}

const runAutoSuggestBatch = async () => {
  const conf = await Swal.fire({
    title: `Jalankan Auto-Suggest (${activeTabLabel.value})?`,
    text: 'Sistem akan mencocokkan tindakan aktif yang belum dimapping ke KPTL v2.0 (kemiripan >= 72%) dan menyimpannya sebagai Draft agar bisa Anda review.',
    icon: 'info',
    showCancelButton: true,
    confirmButtonText: 'Jalankan Auto-Suggest',
    cancelButtonText: 'Batal',
  })
  if (!conf.isConfirmed) return

  autoSuggesting.value = true
  try {
    const res = await satuSehatService.autoSuggestKptlBatch({
      sumber_tabel: activeTab.value,
      min_score: 72,
    })
    Swal.fire('Selesai', res.data?.message || 'Auto-suggest selesai', 'success')
    refreshAll()
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal menjalankan auto-suggest', 'error')
  } finally {
    autoSuggesting.value = false
  }
}

const deleteMapping = async (row) => {
  const conf = await Swal.fire({
    title: 'Hapus Mapping KPTL?',
    text: `Mapping untuk "${row.nama_tindakan}" akan dihapus.`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Hapus',
    cancelButtonText: 'Batal',
  })
  if (!conf.isConfirmed) return

  try {
    await satuSehatService.deleteKptlMapping(row.mapping_id)
    refreshAll()
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal menghapus', 'error')
  }
}

onMounted(() => {
  fetchSummary()
  fetchRows()
})
</script>

<style scoped>
.kptl-page {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.header-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-left: 4px solid #0d6efd;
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
  background: #eff6ff;
  color: #0d6efd;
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

.header-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.tabs-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.tab-btn {
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
  padding: 0.45rem 0.8rem;
  border-radius: 9px;
  font-size: 0.8rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  cursor: pointer;
  transition: all 0.15s ease;
}

.tab-btn:hover {
  border-color: #93c5fd;
  color: #1d4ed8;
}

.tab-btn.active {
  background: #0d6efd;
  color: #fff;
  border-color: #0d6efd;
}

.tab-btn.active .tab-count {
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
}

.tab-catalog {
  margin-left: auto;
}

.tab-count {
  font-size: 0.7rem;
  background: #f1f5f9;
  color: #334155;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
}

.mini-kpi-row {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 0.65rem;
}

@media (max-width: 992px) {
  .mini-kpi-row { grid-template-columns: repeat(2, 1fr); }
}

.mini-kpi {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 0.65rem 0.9rem;
  display: flex;
  flex-direction: column;
}

.mk-label {
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #64748b;
}

.mk-val {
  font-size: 1.1rem;
  font-weight: 800;
  margin-top: 0.1rem;
}

.filter-card,
.table-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 0.85rem 1rem;
}

.table-card {
  padding: 0;
  overflow: hidden;
}

.kptl-code-pill {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  padding: 0.12rem 0.45rem;
  border-radius: 6px;
  font-size: 0.76rem;
  font-weight: 700;
}

.extra-small {
  font-size: 0.74rem;
}

.btn-xs {
  padding: 0.24rem 0.55rem;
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
  max-width: 820px;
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

.selected-banner {
  padding: 0.75rem 0.9rem;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
}

.banner-ok {
  background: #f0fdf4;
  border-color: #bbf7d0;
}

.banner-neutral {
  background: #f8fafc;
  border-color: #cbd5e1;
}

.banner-empty {
  background: #fffbeb;
  border-color: #fde68a;
}

.section-label {
  font-size: 0.76rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #475569;
  margin-bottom: 0.45rem;
}

.suggest-list {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  max-height: 250px;
  overflow-y: auto;
}

.suggest-item {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0.55rem 0.75rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  transition: all 0.12s ease;
}

.suggest-item:hover {
  background: #f8fafc;
  border-color: #93c5fd;
}

.suggest-item.chosen {
  background: #eff6ff;
  border-color: #2563eb;
  box-shadow: 0 0 0 1px #2563eb;
}
</style>
