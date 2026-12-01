<template>
  <div class="satusehat-mapping-nutrition-page">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
      <div>
        <h5 class="text-base font-bold text-slate-800 flex items-center gap-2 m-0">
          <span class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shadow-sm">
            <i class="fas fa-sliders-h"></i>
          </span>
          Mapping SNOMED CT — Order Nutrisi & Diet (NutritionOrder)
        </h5>
        <p class="text-slate-400 text-xs mt-0.5 mb-0">
          Pemetaan jenis diet skrining gizi & kata kunci ADIME/Permintaan Diet ke terminologi SNOMED CT & UCUM SatuSehat
        </p>
      </div>
      <div class="flex items-center gap-2">
        <router-link
          to="/satusehat/nutrition-order"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 shadow-sm no-underline"
        >
          <i class="fas fa-arrow-left text-xs"></i>
          <span>Monitoring NutritionOrder</span>
        </router-link>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 shadow-sm"
          @click="loadMappings"
          :disabled="loading"
        >
          <i :class="['fas fa-sync-alt text-xs', { 'fa-spin': loading }]"></i>
          <span>Refresh</span>
        </button>
      </div>
    </div>

    <!-- Form Tambah / Edit -->
    <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
      <h6 class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <i class="fas fa-edit text-emerald-600"></i>
        <span>{{ isEdit ? 'Edit Mapping SNOMED Diet' : 'Tambah Mapping SNOMED Diet Baru' }}</span>
      </h6>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label class="form-label-sm">Kode Lokal / Kata Kunci <span class="text-rose-500">*</span></label>
          <input type="text" v-model="form.kode_lokal" class="form-input-sm" placeholder="e.g. Diet Nasi, Rendah Garam, Cairan">
          <div class="text-[10px] text-slate-400 mt-0.5">Sesuai `jenis_diet` di Skrining Gizi atau kata kunci di ADIME</div>
        </div>
        <div>
          <label class="form-label-sm">Kategori Pencocokan</label>
          <select v-model="form.kategori" class="form-input-sm">
            <option value="jenis_diet">jenis_diet (Exact Skrining Gizi)</option>
            <option value="keyword">keyword (Kata Kunci ADIME / Permintaan Diet)</option>
          </select>
        </div>
        <div>
          <label class="form-label-sm">SNOMED Oral Diet Code <span class="text-rose-500">*</span></label>
          <input type="text" v-model="form.oral_diet_code" class="form-input-sm" placeholder="e.g. 435801000124108">
        </div>
        <div>
          <label class="form-label-sm">SNOMED Oral Diet Display <span class="text-rose-500">*</span></label>
          <input type="text" v-model="form.oral_diet_display" class="form-input-sm" placeholder="e.g. Regular diet">
        </div>
        <div>
          <label class="form-label-sm">Exclude Food SNOMED Code (Opsional)</label>
          <input type="text" v-model="form.exclude_food_code" class="form-input-sm" placeholder="e.g. 1296980001">
        </div>
        <div>
          <label class="form-label-sm">Exclude Food Display (Opsional)</label>
          <input type="text" v-model="form.exclude_food_display" class="form-input-sm" placeholder="e.g. Soft drink">
        </div>
        <div>
          <label class="form-label-sm">Nutrient SNOMED Code (Opsional)</label>
          <input type="text" v-model="form.nutrient_code" class="form-input-sm" placeholder="e.g. 444695006">
        </div>
        <div>
          <label class="form-label-sm">Nutrient Display (Opsional)</label>
          <input type="text" v-model="form.nutrient_display" class="form-input-sm" placeholder="e.g. Mineral water">
        </div>
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label class="form-label-sm">Value</label>
            <input type="number" step="0.01" v-model="form.nutrient_value" class="form-input-sm" placeholder="2">
          </div>
          <div>
            <label class="form-label-sm">Unit</label>
            <input type="text" v-model="form.nutrient_unit" class="form-input-sm" placeholder="L">
          </div>
          <div>
            <label class="form-label-sm">UCUM Code</label>
            <input type="text" v-model="form.nutrient_ucum_code" class="form-input-sm" placeholder="L">
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-2 mt-4">
        <button type="button" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold" @click="resetForm">
          Reset
        </button>
        <button type="button" class="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50" :disabled="saving" @click="saveMapping">
          <i class="fas mr-1" :class="saving ? 'fa-spinner fa-spin' : 'fa-save'"></i>
          {{ isEdit ? 'Perbarui Mapping' : 'Simpan Mapping' }}
        </button>
      </div>
    </div>

    <!-- Tabel Mapping -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="p-3 border-b border-slate-200 flex items-center justify-between gap-3">
        <div class="text-xs font-bold text-slate-700">Daftar Mapping SNOMED Nutrisi ({{ list.length }})</div>
        <input
          type="text"
          v-model="search"
          @input="loadMappings"
          class="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg w-64 focus:outline-none focus:border-emerald-500"
          placeholder="Cari kode lokal / SNOMED..."
        >
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
              <th class="py-2.5 px-3">Kode Lokal</th>
              <th class="py-2.5 px-3">Kategori</th>
              <th class="py-2.5 px-3">Oral Diet (SNOMED CT)</th>
              <th class="py-2.5 px-3">Exclude Food</th>
              <th class="py-2.5 px-3">Nutrient (UCUM)</th>
              <th class="py-2.5 px-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="6" class="py-8 text-center text-slate-400">
                <i class="fas fa-spinner fa-spin mr-1"></i> Memuat data mapping...
              </td>
            </tr>
            <tr v-else-if="list.length === 0">
              <td colspan="6" class="py-8 text-center text-slate-400">Belum ada data mapping.</td>
            </tr>
            <tr v-else v-for="m in list" :key="m.id" class="hover:bg-slate-50">
              <td class="py-2.5 px-3 font-bold text-slate-800">{{ m.kode_lokal }}</td>
              <td class="py-2.5 px-3">
                <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold" :class="m.kategori === 'jenis_diet' ? 'bg-sky-50 text-sky-700' : 'bg-purple-50 text-purple-700'">
                  {{ m.kategori }}
                </span>
              </td>
              <td class="py-2.5 px-3">
                <span class="font-mono text-teal-700 font-bold">{{ m.oral_diet_code }}</span>
                <div class="text-[11px] text-slate-600">{{ m.oral_diet_display }}</div>
              </td>
              <td class="py-2.5 px-3 text-[11px] text-slate-600">
                <span v-if="m.exclude_food_code" class="font-mono text-rose-600">{{ m.exclude_food_code }}</span>
                <div v-if="m.exclude_food_display">{{ m.exclude_food_display }}</div>
                <span v-if="!m.exclude_food_code" class="text-slate-400">-</span>
              </td>
              <td class="py-2.5 px-3 text-[11px] text-slate-600">
                <div v-if="m.nutrient_code">
                  <span class="font-mono text-indigo-600">{{ m.nutrient_code }}</span> — {{ m.nutrient_display }}
                  <div class="font-semibold">{{ m.nutrient_value }} {{ m.nutrient_ucum_code || m.nutrient_unit }}</div>
                </div>
                <span v-else class="text-slate-400">-</span>
              </td>
              <td class="py-2.5 px-3 text-center whitespace-nowrap">
                <button type="button" class="px-2 py-1 rounded bg-sky-50 text-sky-700 hover:bg-sky-100 mr-1" @click="editItem(m)" title="Edit">
                  <i class="fas fa-edit"></i>
                </button>
                <button type="button" class="px-2 py-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100" @click="deleteItem(m)" title="Hapus">
                  <i class="fas fa-trash"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script>
import Swal from 'sweetalert2'
import satuSehatService from '@/services/satuSehatService'

export default {
  name: 'SatuSehatMappingNutritionView',
  data() {
    return {
      loading: false,
      saving: false,
      isEdit: false,
      search: '',
      list: [],
      form: {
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
  mounted() {
    this.loadMappings()
  },
  methods: {
    async loadMappings() {
      this.loading = true
      try {
        const res = await satuSehatService.getNutritionMappings({ search: this.search, per_page: 100 })
        if (res.data?.success) {
          this.list = res.data.data?.data || res.data.data || []
        }
      } catch (err) {
        console.error('Error loading nutrition mappings:', err)
      } finally {
        this.loading = false
      }
    },
    editItem(m) {
      this.isEdit = true
      this.form = {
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
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    resetForm() {
      this.isEdit = false
      this.form = {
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
      if (!this.form.kode_lokal || !this.form.oral_diet_code || !this.form.oral_diet_display) {
        Swal.fire('Perhatian', 'Kode lokal, SNOMED Oral Diet Code, dan Display wajib diisi.', 'warning')
        return
      }
      this.saving = true
      try {
        const res = await satuSehatService.saveNutritionMapping(this.form)
        if (res.data?.success) {
          Swal.fire({ icon: 'success', title: 'Tersimpan', timer: 1200, showConfirmButton: false })
          this.resetForm()
          await this.loadMappings()
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.saving = false
      }
    },
    async deleteItem(m) {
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
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      }
    },
  },
}
</script>

<style scoped>
.form-label-sm {
  @apply block text-[11px] font-semibold text-slate-600 mb-1;
}
.form-input-sm {
  @apply w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500;
}
</style>

