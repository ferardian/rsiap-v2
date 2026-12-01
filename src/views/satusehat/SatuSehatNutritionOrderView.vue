<template>
  <div class="satusehat-nutrition-page">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
      <div>
        <h5 class="text-base font-bold text-slate-800 flex items-center gap-2 m-0">
          <span class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shadow-sm">
            <i class="fas fa-apple-alt"></i>
          </span>
          Integrasi SatuSehat — Order Nutrisi Pasien (NutritionOrder)
        </h5>
        <p class="text-slate-400 text-xs mt-0.5 mb-0">
          Sinkronisasi ADIME Gizi, Permintaan Diet, & Skrining Gizi ke spesifikasi FHIR R4 NutritionOrder
        </p>
      </div>

      <!-- Header Actions -->
      <div class="flex items-center gap-2 flex-shrink-0 flex-wrap">
        <button
          type="button"
          class="btn-header-action btn-mapping"
          @click="openMappingModal"
        >
          <i class="fas fa-sliders-h text-xs"></i>
          <span>Mapping SNOMED Diet</span>
        </button>
        <button
          type="button"
          class="btn-header-action btn-refresh"
          @click="fetchData(false)"
          :disabled="loading"
        >
          <i :class="['fas fa-sync-alt text-xs', { 'fa-spin': loading }]"></i>
          <span>Refresh</span>
        </button>
        <button
          type="button"
          class="btn-header-action btn-sync"
          @click="handleSyncBatch"
          :disabled="syncLoading"
        >
          <i :class="['fas text-xs', syncLoading ? 'fa-circle-notch fa-spin' : 'fa-cloud-upload-alt']"></i>
          <span>{{ syncLoading ? 'Syncing...' : 'Sync Pending' }}</span>
        </button>
      </div>
    </div>

    <!-- Stats Summary Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
      <div class="bg-white rounded-xl border border-slate-200 p-3 shadow-sm flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm flex-shrink-0">
          <i class="fas fa-utensils"></i>
        </div>
        <div>
          <div class="text-[11px] text-slate-400 font-medium leading-none">Total Order Nutrisi</div>
          <div class="text-lg font-bold text-slate-800 mt-1 leading-none">{{ stats.total }}</div>
        </div>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 p-3 shadow-sm flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center text-sm flex-shrink-0">
          <i class="fas fa-check-double"></i>
        </div>
        <div>
          <div class="text-[11px] text-slate-400 font-medium leading-none">Sudah Tersinkron (Synced)</div>
          <div class="text-lg font-bold text-teal-600 mt-1 leading-none">{{ stats.synced }}</div>
        </div>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 p-3 shadow-sm flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-sm flex-shrink-0">
          <i class="fas fa-clock"></i>
        </div>
        <div>
          <div class="text-[11px] text-slate-400 font-medium leading-none">Belum Tersinkron (Pending)</div>
          <div class="text-lg font-bold text-amber-600 mt-1 leading-none">{{ stats.unsynced }}</div>
        </div>
      </div>
    </div>

    <!-- Filter Bar Card -->
    <div class="bg-white rounded-xl border border-slate-200 p-3 shadow-sm mb-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="relative flex-1 max-w-md">
          <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
          <input
            type="text"
            v-model="filters.search"
            class="filter-search-input"
            placeholder="Cari No. Rawat, Nama Pasien, RM, Jenis Diet..."
            @keyup.enter="fetchData(true)"
          >
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select v-model="filters.filterBy" @change="fetchData(true)" class="filter-select">
            <option value="tanggal">Filter: Tgl Catatan / Diet</option>
            <option value="tgl_registrasi">Filter: Tgl Registrasi</option>
          </select>

          <select v-model="filters.status" @change="fetchData(true)" class="filter-select">
            <option value="all">Semua Status</option>
            <option value="synced">Sudah Sync</option>
            <option value="unsynced">Belum Sync</option>
          </select>

          <div class="flex items-center gap-1.5 bg-slate-50 border border-solid border-slate-200 rounded-lg px-2 py-1">
            <input type="date" v-model="filters.tglAwal" @change="fetchData(true)" class="filter-date-input">
            <span class="text-slate-400 text-xs">s/d</span>
            <input type="date" v-model="filters.tglAkhir" @change="fetchData(true)" class="filter-date-input">
          </div>
        </div>
      </div>
    </div>

    <!-- Data Table Card -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th class="py-3 px-3 w-10 text-center">No</th>
              <th class="py-3 px-3">Pasien & Encounter</th>
              <th class="py-3 px-3">Tanggal & Sumber</th>
              <th class="py-3 px-3">Diet & Skrining Gizi</th>
              <th class="py-3 px-3">Mapping SNOMED CT</th>
              <th class="py-3 px-3">Orderer (Petugas)</th>
              <th class="py-3 px-3">Status SatuSehat</th>
              <th class="py-3 px-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            <tr v-if="loading">
              <td colspan="8" class="py-10 text-center text-slate-400">
                <i class="fas fa-spinner fa-spin mr-2"></i> Memuat data NutritionOrder...
              </td>
            </tr>
            <tr v-else-if="items.length === 0">
              <td colspan="8" class="py-10 text-center text-slate-400">
                <i class="fas fa-inbox text-2xl mb-2 block text-slate-300"></i>
                Tidak ada data diet / gizi pada periode ini.
              </td>
            </tr>
            <tr v-else v-for="(item, idx) in items" :key="itemRowKey(item)" class="hover:bg-slate-50/70 transition-colors">
              <td class="py-3 px-3 text-center text-slate-400 font-medium">
                {{ (pagination.current_page - 1) * pagination.per_page + idx + 1 }}
              </td>

              <!-- Pasien & Encounter -->
              <td class="py-3 px-3">
                <div class="font-bold text-slate-800">{{ item.nm_pasien }}</div>
                <div class="text-[11px] text-slate-500 font-mono">RM: {{ item.no_rkm_medis }} • {{ item.no_rawat }}</div>
                <div class="mt-1">
                  <span v-if="item.id_encounter" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-mono">
                    <i class="fas fa-link text-[9px]"></i> Enc: {{ shortId(item.id_encounter) }}
                  </span>
                  <span v-else class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 border border-rose-200 text-[10px]">
                    Belum ada Encounter
                  </span>
                </div>
              </td>

              <!-- Tanggal & Sumber -->
              <td class="py-3 px-3 whitespace-nowrap">
                <div class="font-semibold text-slate-700">{{ formatDate(item.tanggal) }}</div>
                <div class="text-[11px] text-slate-400">{{ formatTime(item.tanggal) }}</div>
                <span class="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold"
                  :class="sumberBadgeClass(item.sumber_data)">
                  {{ item.sumber_data }}
                </span>
              </td>

              <!-- Diet & Skrining -->
              <td class="py-3 px-3 max-w-xs">
                <div v-if="item.jenis_diet" class="inline-block px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold mb-1">
                  Skrining: {{ item.jenis_diet }}
                </div>
                <div v-if="item.pagi || item.siang || item.sore" class="text-[11px] text-slate-600 mb-0.5">
                  Jadwal: P({{ item.pagi || '-' }}) S({{ item.siang || '-' }}) Sr({{ item.sore || '-' }})
                </div>
                <div v-if="item.permintaan_khusus && item.permintaan_khusus !== '-'" class="text-[11px] text-slate-700">
                  <span class="font-semibold">Khusus:</span> {{ item.permintaan_khusus }}
                </div>
                <div v-if="item.intervensi && item.intervensi !== '-'" class="text-[11px] text-slate-500 line-clamp-2">
                  {{ item.intervensi }}
                </div>
              </td>

              <!-- Mapping SNOMED CT -->
              <td class="py-3 px-3 max-w-xs">
                <div v-if="item.resolved_mapping">
                  <div class="flex items-center gap-1.5">
                    <span class="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 font-mono text-[10px] font-bold">
                      {{ item.resolved_mapping.oral_diet_code }}
                    </span>
                    <span class="text-[10px] text-slate-400">{{ item.resolved_mapping.matched_by }}</span>
                  </div>
                  <div class="text-[11px] font-semibold text-slate-700 mt-0.5">{{ item.resolved_mapping.oral_diet_display }}</div>
                  <div v-if="item.resolved_mapping.exclude_food_code" class="text-[10px] text-rose-600 mt-0.5">
                    Exclude: {{ item.resolved_mapping.exclude_food_display }} ({{ item.resolved_mapping.exclude_food_code }})
                  </div>
                  <div v-if="item.resolved_mapping.nutrient_code" class="text-[10px] text-indigo-600 mt-0.5">
                    Nutrient: {{ item.resolved_mapping.nutrient_display }} ({{ item.resolved_mapping.nutrient_value }} {{ item.resolved_mapping.nutrient_ucum_code }})
                  </div>
                </div>
              </td>

              <!-- Orderer -->
              <td class="py-3 px-3">
                <div class="font-semibold text-slate-700">{{ item.nm_petugas || '-' }}</div>
                <div class="text-[10px] font-mono" :class="item.ktppraktisi ? 'text-slate-400' : 'text-rose-500'">
                  {{ item.ktppraktisi ? 'NIK: ' + item.ktppraktisi : 'NIK Petugas Kosong' }}
                </div>
              </td>

              <!-- Status -->
              <td class="py-3 px-3">
                <div v-if="item.id_nutrition_order">
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                    <i class="fas fa-check-circle text-[10px]"></i> Synced
                  </span>
                  <div class="text-[10px] text-slate-400 font-mono mt-1">{{ shortId(item.id_nutrition_order) }}</div>
                </div>
                <span v-else class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
                  <i class="fas fa-clock text-[10px]"></i> Pending
                </span>
              </td>

              <!-- Aksi -->
              <td class="py-3 px-3 text-center whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    class="btn-row-json"
                    @click="openJsonPreview(item)"
                    title="Preview Payload JSON FHIR R4"
                  >
                    <i class="fas fa-code"></i>
                  </button>
                  <button
                    type="button"
                    class="btn-row-action"
                    :class="item.id_nutrition_order ? 'btn-update' : 'btn-send'"
                    :disabled="singleLoadingKey === itemRowKey(item) || !item.id_encounter || !item.no_ktp || !item.ktppraktisi"
                    @click="handleSendSingle(item)"
                  >
                    <i class="fas mr-1" :class="singleLoadingKey === itemRowKey(item) ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
                    {{ item.id_nutrition_order ? 'Update' : 'Kirim' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="pagination.last_page > 1" class="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
        <div>Menampilkan {{ pagination.from || 0 }} - {{ pagination.to || 0 }} dari {{ pagination.total }} data</div>
        <div class="flex items-center gap-1">
          <button
            type="button"
            class="btn-page-nav"
            :disabled="pagination.current_page <= 1"
            @click="changePage(pagination.current_page - 1)"
          >
            Prev
          </button>
          <span class="px-2 font-semibold text-slate-700">Hal {{ pagination.current_page }} / {{ pagination.last_page }}</span>
          <button
            type="button"
            class="btn-page-nav"
            :disabled="pagination.current_page >= pagination.last_page"
            @click="changePage(pagination.current_page + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Preview JSON -->
    <div class="modal fade" id="nutritionJsonModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content border-0 shadow-xl rounded-2xl overflow-hidden">
          <div class="modal-header bg-slate-800 text-white py-3 px-4">
            <h6 class="modal-title text-sm font-bold flex items-center gap-2">
              <i class="fas fa-code text-emerald-400"></i>
              <span>Preview Payload FHIR R4 (NutritionOrder)</span>
            </h6>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4 bg-slate-900">
            <pre class="text-xs text-emerald-300 font-mono overflow-x-auto max-h-96 m-0">{{ formattedJsonPayload }}</pre>
          </div>
          <div class="modal-footer bg-slate-50 py-2.5 px-4 flex justify-between">
            <button type="button" class="btn btn-sm btn-outline-secondary" @click="copyJsonPayload">
              <i class="fas fa-copy mr-1"></i> Salin JSON
            </button>
            <button type="button" class="btn btn-sm btn-secondary" data-bs-dismiss="modal">Tutup</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Mapping SNOMED CT Diet -->
    <div class="modal fade" id="nutritionMappingModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-xl rounded-2xl overflow-hidden">
          <div class="modal-header bg-emerald-700 text-white py-3 px-4">
            <h6 class="modal-title text-sm font-bold flex items-center gap-2">
              <i class="fas fa-sliders-h"></i>
              <span>Pemetaan Diet & Nutrisi ke SNOMED CT (satu_sehat_mapping_nutrition)</span>
            </h6>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4 bg-slate-50">
            <!-- Form -->
            <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
              <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label class="modal-form-label">Kode Lokal / Kata Kunci <span class="text-rose-500">*</span></label>
                  <input type="text" v-model="formMapping.kode_lokal" class="modal-form-input" placeholder="e.g. Diet Nasi / Rendah Garam">
                </div>
                <div>
                  <label class="modal-form-label">Kategori Pencocokan</label>
                  <select v-model="formMapping.kategori" class="modal-form-input">
                    <option value="jenis_diet">jenis_diet (Exact Skrining Gizi)</option>
                    <option value="keyword">keyword (Kata Kunci Teks ADIME/Diet)</option>
                  </select>
                </div>
                <div>
                  <label class="modal-form-label">SNOMED Oral Diet Code <span class="text-rose-500">*</span></label>
                  <input type="text" v-model="formMapping.oral_diet_code" class="modal-form-input" placeholder="e.g. 435801000124108">
                </div>
                <div>
                  <label class="modal-form-label">SNOMED Oral Diet Display <span class="text-rose-500">*</span></label>
                  <input type="text" v-model="formMapping.oral_diet_display" class="modal-form-input" placeholder="e.g. Regular diet">
                </div>
                <div>
                  <label class="modal-form-label">Exclude Food Code (Opsional)</label>
                  <input type="text" v-model="formMapping.exclude_food_code" class="modal-form-input" placeholder="e.g. 1296980001">
                </div>
                <div>
                  <label class="modal-form-label">Exclude Food Display (Opsional)</label>
                  <input type="text" v-model="formMapping.exclude_food_display" class="modal-form-input" placeholder="e.g. Soft drink">
                </div>
                <div>
                  <label class="modal-form-label">Nutrient SNOMED Code (Opsional)</label>
                  <input type="text" v-model="formMapping.nutrient_code" class="modal-form-input" placeholder="e.g. 444695006">
                </div>
                <div>
                  <label class="modal-form-label">Nutrient Display (Opsional)</label>
                  <input type="text" v-model="formMapping.nutrient_display" class="modal-form-input" placeholder="e.g. Mineral water">
                </div>
                <div class="grid grid-cols-3 gap-2">
                  <div>
                    <label class="modal-form-label">Value</label>
                    <input type="number" step="0.01" v-model="formMapping.nutrient_value" class="modal-form-input" placeholder="2">
                  </div>
                  <div>
                    <label class="modal-form-label">Unit</label>
                    <input type="text" v-model="formMapping.nutrient_unit" class="modal-form-input" placeholder="L">
                  </div>
                  <div>
                    <label class="modal-form-label">UCUM</label>
                    <input type="text" v-model="formMapping.nutrient_ucum_code" class="modal-form-input" placeholder="L">
                  </div>
                </div>
              </div>
              <div class="flex justify-end gap-2 mt-3">
                <button type="button" class="btn-reset-form" @click="resetFormMapping">Reset</button>
                <button type="button" class="btn-save-mapping" :disabled="saveMappingLoading" @click="saveMapping">
                  <i class="fas fa-save mr-1"></i> Simpan Pemetaan
                </button>
              </div>
            </div>

            <!-- Table Mapping -->
            <div class="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                    <th class="py-2.5 px-3">Kode Lokal</th>
                    <th class="py-2.5 px-3">Kategori</th>
                    <th class="py-2.5 px-3">Oral Diet (SNOMED)</th>
                    <th class="py-2.5 px-3">Exclude / Nutrient</th>
                    <th class="py-2.5 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-for="m in mappingList" :key="m.id" class="hover:bg-slate-50">
                    <td class="py-2 px-3 font-bold text-slate-800">{{ m.kode_lokal }}</td>
                    <td class="py-2 px-3">
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold" :class="m.kategori === 'jenis_diet' ? 'bg-sky-50 text-sky-700' : 'bg-purple-50 text-purple-700'">
                        {{ m.kategori }}
                      </span>
                    </td>
                    <td class="py-2 px-3">
                      <span class="font-mono text-teal-700 font-bold">{{ m.oral_diet_code }}</span> — {{ m.oral_diet_display }}
                    </td>
                    <td class="py-2 px-3 text-[11px] text-slate-500">
                      <div v-if="m.exclude_food_code">Excl: {{ m.exclude_food_display }} ({{ m.exclude_food_code }})</div>
                      <div v-if="m.nutrient_code">Nutr: {{ m.nutrient_display }} {{ m.nutrient_value }} {{ m.nutrient_ucum_code }}</div>
                      <span v-if="!m.exclude_food_code && !m.nutrient_code">-</span>
                    </td>
                    <td class="py-2 px-3 text-center whitespace-nowrap">
                      <button type="button" class="btn-icon-edit mr-1.5" @click="editMapping(m)"><i class="fas fa-edit"></i></button>
                      <button type="button" class="btn-icon-delete" @click="deleteMapping(m)"><i class="fas fa-trash"></i></button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div class="modal-footer bg-slate-50 py-2.5 px-4">
            <button type="button" class="btn btn-sm btn-secondary" data-bs-dismiss="modal">Tutup</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import dayjs from 'dayjs'
import Swal from 'sweetalert2'
import { Modal } from 'bootstrap'
import satuSehatService from '@/services/satuSehatService'

export default {
  name: 'SatuSehatNutritionOrderView',
  data() {
    return {
      loading: false,
      syncLoading: false,
      singleLoadingKey: null,
      items: [],
      stats: { total: 0, synced: 0, unsynced: 0 },
      filters: {
        tglAwal: dayjs().subtract(7, 'day').format('YYYY-MM-DD'),
        tglAkhir: dayjs().format('YYYY-MM-DD'),
        filterBy: 'tanggal',
        status: 'all',
        search: '',
        page: 1,
      },
      pagination: {
        current_page: 1,
        last_page: 1,
        per_page: 15,
        total: 0,
        from: 0,
        to: 0,
      },
      previewItem: null,
      jsonModalInstance: null,
      mappingModalInstance: null,
      mappingList: [],
      saveMappingLoading: false,
      formMapping: {
        kode_lokal: '',
        kategori: 'jenis_diet',
        oral_diet_code: '',
        oral_diet_display: '',
        exclude_food_code: '',
        exclude_food_display: '',
        nutrient_code: '',
        nutrient_display: '',
        nutrient_value: '',
        nutrient_unit: '',
        nutrient_ucum_code: '',
      },
    }
  },
  computed: {
    formattedJsonPayload() {
      if (!this.previewItem) return ''
      const item = this.previewItem
      const map = item.resolved_mapping || {}
      const payload = {
        resourceType: 'NutritionOrder',
        status: 'active',
        intent: 'proposal',
        patient: {
          reference: `Patient/${item.no_ktp ? 'Lookup-by-NIK-' + item.no_ktp : 'Patient_id'}`,
          display: item.nm_pasien,
        },
        encounter: {
          reference: `Encounter/${item.id_encounter || 'Encounter_id'}`,
        },
        dateTime: item.tanggal ? dayjs(item.tanggal).format('YYYY-MM-DDTHH:mm:ss+07:00') : '',
        orderer: {
          reference: `Practitioner/${item.ktppraktisi ? 'Lookup-by-NIK-' + item.ktppraktisi : 'Practitioner_id'}`,
          display: item.nm_petugas || undefined,
        },
        oralDiet: {
          type: [
            {
              coding: [
                {
                  system: 'http://snomed.info/sct',
                  code: map.oral_diet_code || '435801000124108',
                  display: map.oral_diet_display || 'Regular diet',
                },
              ],
            },
          ],
        },
      }

      if (map.exclude_food_code && map.exclude_food_display) {
        payload.excludeFoodModifier = [
          {
            coding: [
              {
                system: 'http://snomed.info/sct',
                code: map.exclude_food_code,
                display: map.exclude_food_display,
              },
            ],
          },
        ]
      }

      if (map.nutrient_code && map.nutrient_display && map.nutrient_value) {
        payload.oralDiet.nutrient = [
          {
            modifier: {
              coding: [
                {
                  system: 'http://snomed.info/sct',
                  code: map.nutrient_code,
                  display: map.nutrient_display,
                },
              ],
            },
            amount: {
              value: Number(map.nutrient_value),
              unit: map.nutrient_unit || map.nutrient_ucum_code || 'L',
              system: 'http://unitsofmeasure.org',
              code: map.nutrient_ucum_code || map.nutrient_unit || 'L',
            },
          },
        ]
      }

      return JSON.stringify(payload, null, 2)
    },
  },
  mounted() {
    const jsonEl = document.getElementById('nutritionJsonModal')
    if (jsonEl) this.jsonModalInstance = new Modal(jsonEl)

    const mapEl = document.getElementById('nutritionMappingModal')
    if (mapEl) this.mappingModalInstance = new Modal(mapEl)

    this.fetchData(true)
  },
  methods: {
    itemRowKey(item) {
      return `${item.no_rawat}_${item.tanggal}`
    },
    shortId(id) {
      if (!id) return ''
      return id.length > 14 ? id.slice(0, 8) + '...' + id.slice(-4) : id
    },
    formatDate(dt) {
      return dt ? dayjs(dt).format('DD/MM/YYYY') : '-'
    },
    formatTime(dt) {
      return dt ? dayjs(dt).format('HH:mm:ss') : '-'
    },
    sumberBadgeClass(sumber) {
      if (sumber === 'gabungan') return 'bg-emerald-50 text-emerald-700 border border-emerald-200'
      if (sumber === 'permintaan_diet') return 'bg-amber-50 text-amber-700 border border-amber-200'
      return 'bg-sky-50 text-sky-700 border border-sky-200'
    },
    async fetchData(resetPage = false) {
      if (resetPage) this.filters.page = 1
      this.loading = true
      try {
        const res = await satuSehatService.getNutritionOrders({
          tglAwal: this.filters.tglAwal,
          tglAkhir: this.filters.tglAkhir,
          filterBy: this.filters.filterBy,
          status: this.filters.status,
          search: this.filters.search,
          page: this.filters.page,
          per_page: 15,
        })
        if (res.data?.success) {
          const pag = res.data.data
          this.items = pag?.data || []
          this.pagination = {
            current_page: pag?.current_page || 1,
            last_page: pag?.last_page || 1,
            per_page: pag?.per_page || 15,
            total: pag?.total || 0,
            from: pag?.from || 0,
            to: pag?.to || 0,
          }
          this.stats = res.data.stats || { total: 0, synced: 0, unsynced: 0 }
        }
      } catch (err) {
        console.error('Fetch NutritionOrder error:', err)
        Swal.fire('Error', 'Gagal memuat data NutritionOrder', 'error')
      } finally {
        this.loading = false
      }
    },
    changePage(page) {
      this.filters.page = page
      this.fetchData(false)
    },
    async handleSendSingle(item) {
      const key = this.itemRowKey(item)
      this.singleLoadingKey = key
      try {
        const res = await satuSehatService.sendSingleNutritionOrder({
          no_rawat: item.no_rawat,
          tanggal: item.tanggal,
        })
        if (res.data?.success) {
          Swal.fire({
            icon: 'success',
            title: 'Berhasil!',
            text: res.data.message || 'NutritionOrder berhasil dikirim ke SatuSehat.',
            timer: 1800,
            showConfirmButton: false,
          })
          this.fetchData(false)
        } else {
          Swal.fire('Gagal', res.data?.message || 'Gagal mengirim NutritionOrder', 'error')
        }
      } catch (err) {
        Swal.fire('Gagal Kirim', err.response?.data?.message || err.message, 'error')
      } finally {
        this.singleLoadingKey = null
      }
    },
    async handleSyncBatch() {
      const confirm = await Swal.fire({
        title: 'Sync Batch NutritionOrder?',
        text: `Sinkronkan data pending periode ${this.filters.tglAwal} s/d ${this.filters.tglAkhir} ke SatuSehat?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ya, Jalankan',
        cancelButtonText: 'Batal',
      })
      if (!confirm.isConfirmed) return

      this.syncLoading = true
      try {
        const res = await satuSehatService.syncNutritionOrder({
          tglAwal: this.filters.tglAwal,
          tglAkhir: this.filters.tglAkhir,
        })
        Swal.fire('Diproses', res.data?.message || 'Sinkronisasi berjalan di background.', 'success')
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.syncLoading = false
      }
    },
    openJsonPreview(item) {
      this.previewItem = item
      this.jsonModalInstance?.show()
    },
    copyJsonPayload() {
      if (!this.formattedJsonPayload) return
      navigator.clipboard.writeText(this.formattedJsonPayload).then(() => {
        Swal.fire({ icon: 'success', title: 'Tersalin!', timer: 1200, showConfirmButton: false })
      })
    },
    async openMappingModal() {
      this.resetFormMapping()
      this.mappingModalInstance?.show()
      await this.loadMappings()
    },
    async loadMappings() {
      try {
        const res = await satuSehatService.getNutritionMappings({ per_page: 100 })
        if (res.data?.success) {
          this.mappingList = res.data.data?.data || res.data.data || []
        }
      } catch (err) {
        console.error('Load nutrition mapping error:', err)
      }
    },
    editMapping(m) {
      this.formMapping = {
        kode_lokal: m.kode_lokal,
        kategori: m.kategori || 'jenis_diet',
        oral_diet_code: m.oral_diet_code || '',
        oral_diet_display: m.oral_diet_display || '',
        exclude_food_code: m.exclude_food_code || '',
        exclude_food_display: m.exclude_food_display || '',
        nutrient_code: m.nutrient_code || '',
        nutrient_display: m.nutrient_display || '',
        nutrient_value: m.nutrient_value || '',
        nutrient_unit: m.nutrient_unit || '',
        nutrient_ucum_code: m.nutrient_ucum_code || '',
      }
    },
    resetFormMapping() {
      this.formMapping = {
        kode_lokal: '',
        kategori: 'jenis_diet',
        oral_diet_code: '',
        oral_diet_display: '',
        exclude_food_code: '',
        exclude_food_display: '',
        nutrient_code: '',
        nutrient_display: '',
        nutrient_value: '',
        nutrient_unit: '',
        nutrient_ucum_code: '',
      }
    },
    async saveMapping() {
      if (!this.formMapping.kode_lokal || !this.formMapping.oral_diet_code || !this.formMapping.oral_diet_display) {
        Swal.fire('Perhatian', 'Kode lokal, SNOMED Oral Diet Code, dan Display wajib diisi.', 'warning')
        return
      }
      this.saveMappingLoading = true
      try {
        const res = await satuSehatService.saveNutritionMapping(this.formMapping)
        if (res.data?.success) {
          Swal.fire({ icon: 'success', title: 'Tersimpan', timer: 1200, showConfirmButton: false })
          this.resetFormMapping()
          await this.loadMappings()
          this.fetchData(false)
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.saveMappingLoading = false
      }
    },
    async deleteMapping(m) {
      const confirm = await Swal.fire({
        title: 'Hapus Pemetaan?',
        text: `Hapus mapping untuk "${m.kode_lokal}"?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, Hapus',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#e11d48',
      })
      if (!confirm.isConfirmed) return
      try {
        const res = await satuSehatService.deleteNutritionMapping(m.id)
        if (res.data?.success) {
          await this.loadMappings()
          this.fetchData(false)
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      }
    },
  },
}
</script>

<style scoped>
.btn-header-action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
}
.btn-mapping {
  background: #ffffff;
  color: #047857;
  border: 1px solid #a7f3d0;
}
.btn-mapping:hover {
  background: #ecfdf5;
}
.btn-refresh {
  background: #ffffff;
  color: #475569;
  border: 1px solid #cbd5e1;
}
.btn-refresh:hover {
  background: #f8fafc;
}
.btn-sync {
  background: #059669;
  color: #ffffff;
  border: none;
}
.btn-sync:hover:not(:disabled) {
  background: #047857;
}
.filter-search-input {
  width: 100%;
  box-sizing: border-box;
  padding: 6px 12px 6px 32px;
  font-size: 12px;
  background: #f8fafc;
  color: #1e293b;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  transition: all 0.15s ease;
}
.filter-search-input:focus {
  outline: none;
  background: #ffffff;
  border-color: #059669;
  box-shadow: 0 0 0 2px rgba(5, 150, 105, 0.15);
}
.filter-select {
  font-size: 12px;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 6px 10px;
  color: #334155;
  cursor: pointer;
}
.filter-select:focus {
  outline: none;
  border-color: #059669;
}
.filter-date-input {
  border: none;
  background: transparent;
  font-size: 12px;
  color: #334155;
  outline: none;
}
.btn-row-json {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: #f1f5f9;
  color: #475569;
  border: 1px solid #cbd5e1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
}
.btn-row-json:hover {
  background: #e2e8f0;
  color: #0f172a;
}
.btn-row-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 600;
  border-radius: 6px;
  border: none;
  color: #ffffff;
  cursor: pointer;
  transition: all 0.15s ease;
}
.btn-row-action:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.btn-send {
  background: #059669;
}
.btn-send:hover:not(:disabled) {
  background: #047857;
}
.btn-update {
  background: #0284c7;
}
.btn-update:hover:not(:disabled) {
  background: #0369a1;
}
.btn-page-nav {
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 600;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #475569;
  cursor: pointer;
}
.btn-page-nav:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.modal-form-label {
  display: block;
  font-size: 11px;
  font-weight: 700;
  color: #475569;
  margin-bottom: 4px;
}
.modal-form-input {
  width: 100%;
  box-sizing: border-box;
  padding: 6px 10px;
  font-size: 12px;
  background: #ffffff;
  color: #1e293b;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  transition: all 0.15s ease;
}
.modal-form-input:focus {
  outline: none;
  border-color: #059669;
  box-shadow: 0 0 0 2px rgba(5, 150, 105, 0.15);
}
.btn-reset-form {
  padding: 6px 14px;
  border-radius: 8px;
  background: #f1f5f9;
  color: #475569;
  border: 1px solid #cbd5e1;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.btn-reset-form:hover {
  background: #e2e8f0;
}
.btn-save-mapping {
  padding: 6px 16px;
  border-radius: 8px;
  background: #059669;
  color: #ffffff;
  border: none;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.btn-save-mapping:hover:not(:disabled) {
  background: #047857;
}
.btn-icon-edit,
.btn-icon-delete {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.btn-icon-edit {
  background: #e0f2fe;
  color: #0369a1;
}
.btn-icon-delete {
  background: #ffe4e6;
  color: #be123c;
}
</style>

