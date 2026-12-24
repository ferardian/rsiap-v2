<template>
  <div class="satusehat-encounter-view">
    <div class="page-header d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div class="header-text">
        <h2 class="page-title mb-1">Monitoring Encounter</h2>
        <p class="page-subtitle text-secondary mb-0">Daftar log sinkronisasi SatuSehat Encounter</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="card border-0 shadow-sm mb-4 animate__animated animate__fadeInDown">
      <div class="card-body">
        <div class="row g-3">
          <div class="col-md-2">
            <label class="form-label text-xs fw-bold text-uppercase text-muted mb-2 tracking-wide">Tanggal Awal</label>
            <div class="date-input-wrapper">
              <input 
                type="date" 
                class="form-control form-control-custom" 
                v-model="filters.tgl_awal"
                @change="fetchData(true)"
              >
            </div>
          </div>
          <div class="col-md-2">
            <label class="form-label text-xs fw-bold text-uppercase text-muted mb-2 tracking-wide">Tanggal Akhir</label>
            <div class="date-input-wrapper">
              <input 
                type="date" 
                class="form-control form-control-custom" 
                v-model="filters.tgl_akhir"
                :min="filters.tgl_awal"
                @change="fetchData(true)"
              >
            </div>
          </div>
          <div class="col-md-2">
            <label class="form-label text-xs fw-bold text-uppercase text-muted mb-2 tracking-wide">Status Sinkronisasi</label>
            <select class="form-select form-control-custom" v-model="filters.status" @change="fetchData(true)">
              <option value="">Semua Status</option>
              <option value="sukses">Sukses</option>
              <option value="gagal">Gagal / Error</option>
              <option value="belum">Belum Sinkron</option>
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label text-xs fw-bold text-uppercase text-muted mb-2 tracking-wide">Cari Pasien / No. Rawat</label>
            <input type="text" class="form-control form-control-custom" v-model="filters.keyword" placeholder="Nama / No. RM / No. Rawat..." @keyup.enter="fetchData(true)">
          </div>
          <div class="col-md-3 d-flex align-items-end gap-2">
            <button class="btn btn-primary flex-fill py-2" @click="fetchData(true)">
              <i class="fas fa-sync-alt me-2"></i> Refresh List
            </button>
            <button class="btn btn-success flex-fill py-2" @click="handleSync" :disabled="syncLoading">
              <span v-if="syncLoading" class="spinner-border spinner-border-sm me-2" role="status"></span>
              <i v-else class="fas fa-paper-plane me-2"></i> Kirim Data
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card border-0 shadow-sm animate__animated animate__fadeInUp animate__delay-1s">
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover table-custom mb-0">
            <thead>
              <tr>
                <th class="ps-4 text-nowrap">No. Rawat & Tanggal</th>
                <th class="text-nowrap">Pasien</th>
                <th class="text-center text-nowrap">Jenis / Kelas</th>
                <th class="text-nowrap">Poliklinik</th>
                <th class="text-nowrap">ID Encounter</th>
                <th class="text-nowrap">Status</th>
                <th class="text-center text-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="7" class="text-center py-5">
                  <div class="spinner-border text-primary" role="status"></div>
                  <p class="text-muted mt-2 mb-0">Memuat data encounter...</p>
                </td>
              </tr>
              <tr v-else-if="items.length === 0">
                <td colspan="7" class="text-center py-5">
                  <i class="fas fa-inbox fa-3x text-muted mb-3 opacity-50"></i>
                  <h6 class="text-muted">Tidak ada data encounter</h6>
                </td>
              </tr>
              <tr v-for="(item, index) in items" :key="index" v-else>
                <td class="ps-4">
                  <span class="fw-bold text-dark d-block mb-1">{{ item.no_rawat }}</span>
                  <span class="text-xs text-muted">
                    <i class="fas fa-calendar-alt me-1"></i> {{ item.tgl_registrasi }} {{ item.jam_reg }}
                  </span>
                </td>
                <td>
                  <span class="d-block fw-bold text-dark mb-1">{{ item.nm_pasien }}</span>
                  <span class="text-xs text-muted">
                    <i class="fas fa-id-card me-1"></i> {{ item.no_ktp || '-' }}
                  </span>
                </td>
                <td class="text-center">
                  <span v-if="item.status_lanjut === 'Ranap'" class="badge badge-soft-danger" title="Inpatient">
                    IMP
                  </span>
                  <span v-else-if="item.kd_poli === 'IGDK'" class="badge badge-soft-warning" title="Emergency">
                    EMER
                  </span>
                  <span v-else class="badge badge-soft-info" title="Ambulatory">
                    AMB
                  </span>
                </td>
                <td>
                  <span class="badge bg-light text-dark border">{{ item.nm_poli }}</span>
                </td>
                <td>
                  <div v-if="item.id_encounter" class="badge-id-success" :title="item.id_encounter">
                    <i class="fas fa-check-circle"></i>
                    <span class="text-truncate text-monospace" style="max-width: 180px;">{{ item.id_encounter }}</span>
                  </div>
                  <div v-else class="badge-id-pending">
                    <i class="fas fa-times-circle"></i>
                    <span>Belum Sync</span>
                  </div>
                </td>
                <td>
                  <div v-if="item.id_encounter" class="badge bg-success">Sukses</div>
                  <div v-else-if="item.pesan_error" class="d-flex flex-column align-items-start gap-1">
                    <span class="badge bg-danger">Gagal</span>
                    <span class="error-text-box" style="max-width: 280px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;" :title="item.pesan_error">
                      {{ item.pesan_error }}
                    </span>
                  </div>
                  <div v-else class="badge bg-secondary">Belum Sinkron</div>
                </td>
                <td class="text-center">
                  <div class="d-inline-flex align-items-center justify-content-center gap-1 flex-wrap">
                    <button
                      v-if="!item.id_encounter && isNikError(item.pesan_error)"
                      class="btn btn-generate-ihs"
                      @click="quickGenerateIhsRow(item)"
                      :disabled="generatingIhsRawat === item.no_rawat"
                      title="Generate / tautkan IHS pasien otomatis lalu langsung sync Encounter"
                    >
                      <span v-if="generatingIhsRawat === item.no_rawat" class="spinner-border spinner-border-sm me-1" role="status"></span>
                      <i v-else class="fas fa-user-plus me-1"></i>
                      Generate IHS
                    </button>
                    <button 
                      class="btn btn-sync-row" 
                      @click="syncSingle(item.no_rawat)"
                      :disabled="syncSingleLoading === item.no_rawat || generatingIhsRawat === item.no_rawat"
                      title="Sync data untuk kunjungan ini saja"
                    >
                      <span v-if="syncSingleLoading === item.no_rawat" class="spinner-border spinner-border-sm me-1" role="status"></span>
                      <i v-else class="fas fa-sync-alt me-1"></i>
                      Sync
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
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div class="text-muted text-sm pb-1">
            Menampilkan <span class="fw-bold text-dark">{{ pagination.from || 0 }}</span> 
            sampai <span class="fw-bold text-dark">{{ pagination.to || 0 }}</span> 
            dari <span class="fw-bold text-dark">{{ pagination.total }}</span> data
          </div>
          
          <nav aria-label="Page navigation" v-if="pagination.last_page > 1">
            <ul class="pagination pagination-sm mb-0">
              <li class="page-item" :class="{ disabled: pagination.current_page === 1 }">
                <button class="page-link" @click="changePage(pagination.current_page - 1)">
                  <i class="fas fa-chevron-left"></i>
                </button>
              </li>
              
              <li class="page-item" v-for="page in displayedPages" :key="page" :class="{ active: page === pagination.current_page }">
                <button class="page-link" @click="changePage(page)">{{ page }}</button>
              </li>
              
              <li class="page-item" :class="{ disabled: pagination.current_page === pagination.last_page }">
                <button class="page-link" @click="changePage(pagination.current_page + 1)">
                  <i class="fas fa-chevron-right"></i>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </div>

    <!-- Modal Manual Generate IHS + Langsung Sync Encounter -->
    <div class="modal fade" id="encounterQuickIhsModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header bg-primary text-white">
            <h5 class="modal-title fw-bold">
              <i class="fas fa-user-plus me-2"></i>Lengkapi &amp; Generate IHS Pasien (Langsung Sync Encounter)
            </h5>
            <button type="button" class="btn-close btn-close-white" @click="closeQuickIhsModal"></button>
          </div>
          <div class="modal-body p-4 bg-light">
            <!-- Info alasan perlu manual -->
            <div v-if="quickIhsReason" class="alert alert-warning border-0 shadow-sm small mb-3">
              <i class="fas fa-exclamation-triangle me-1"></i>
              <strong>Perlu koreksi/kelengkapan:</strong> {{ quickIhsReason }}
            </div>

            <!-- Mode Toggle: NIK Pasien vs NIK Ibu (Bayi) -->
            <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div class="btn-group btn-group-sm" role="group">
                <button
                  type="button"
                  class="btn"
                  :class="quickIhsMode === 'nik' ? 'btn-primary' : 'btn-outline-primary bg-white'"
                  @click="quickIhsMode = 'nik'"
                >
                  <i class="fas fa-id-card me-1"></i> Pasien NIK Sendiri
                </button>
                <button
                  type="button"
                  class="btn"
                  :class="quickIhsMode === 'bayi' ? 'btn-primary' : 'btn-outline-primary bg-white'"
                  @click="quickIhsMode = 'bayi'"
                >
                  <i class="fas fa-baby me-1"></i> Pasien Bayi (NIK Ibu)
                </button>
              </div>
              <span class="badge bg-white text-primary border">
                RM: {{ quickForm.no_rkm_medis }} • {{ quickForm.no_rawat }}
              </span>
            </div>

            <!-- Cek eksisting bayi (khusus mode bayi) -->
            <div v-if="quickIhsMode === 'bayi'" class="card border-0 shadow-sm mb-3">
              <div class="card-body py-2.5">
                <div class="row g-2 align-items-end">
                  <div class="col-md-5">
                    <label class="form-label small fw-bold mb-1">NIK Ibu Kandung (16 Digit) <span class="text-danger">*</span></label>
                    <input type="text" class="form-control form-control-sm font-monospace" v-model="quickForm.nik_ibu" maxlength="16" placeholder="16 digit NIK Ibu">
                  </div>
                  <div class="col-md-3">
                    <label class="form-label small fw-bold mb-1">Kelahiran Kembar</label>
                    <select class="form-select form-select-sm" v-model.number="quickForm.multiple_birth">
                      <option :value="0">0 - Tunggal</option>
                      <option :value="1">1 - Kembar #1</option>
                      <option :value="2">2 - Kembar #2</option>
                      <option :value="3">3 - Kembar #3</option>
                    </select>
                  </div>
                  <div class="col-md-4">
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-primary w-100"
                      :disabled="quickSearchingBaby || !quickForm.nik_ibu"
                      @click="searchQuickBabyOnSatuSehat"
                    >
                      <span v-if="quickSearchingBaby" class="spinner-border spinner-border-sm me-1"></span>
                      <i v-else class="fas fa-cloud-download-alt me-1"></i> Cek di SATUSEHAT
                    </button>
                  </div>
                </div>
                <div v-if="quickBabySearchResults.length" class="mt-2">
                  <div
                    v-for="res in quickBabySearchResults"
                    :key="res.ihs_number"
                    class="d-flex flex-wrap justify-content-between align-items-center gap-2 bg-success-subtle rounded border p-2 mt-1 small"
                  >
                    <div>
                      <span class="badge bg-success font-monospace me-1">{{ res.ihs_number }}</span>
                      <strong>{{ res.name }}</strong> ({{ res.gender }} • {{ res.birthDate }})
                    </div>
                    <button type="button" class="btn btn-sm btn-success rounded-pill px-3" :disabled="quickSubmitting" @click="submitQuickManualIhs(res.ihs_number)">
                      <i class="fas fa-link me-1"></i> Tautkan &amp; Sync Encounter
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <form @submit.prevent="submitQuickManualIhs('')">
              <div class="card border-0 shadow-sm">
                <div class="card-body">
                  <div class="row g-2.5">
                    <div v-if="quickIhsMode === 'nik'" class="col-md-6">
                      <label class="form-label small fw-bold mb-1">NIK Pasien (16 Digit) <span class="text-danger">*</span></label>
                      <input type="text" class="form-control form-control-sm font-monospace" v-model="quickForm.no_ktp" maxlength="16" required>
                    </div>
                    <div :class="quickIhsMode === 'nik' ? 'col-md-6' : 'col-md-6'">
                      <label class="form-label small fw-bold mb-1">Nama Lengkap (Sesuai KTP/KK) <span class="text-danger">*</span></label>
                      <input type="text" class="form-control form-control-sm" v-model="quickForm.nm_pasien" required>
                    </div>
                    <div v-if="quickIhsMode === 'bayi'" class="col-md-6">
                      <label class="form-label small fw-bold mb-1">Nama Ibu Kandung</label>
                      <input type="text" class="form-control form-control-sm" v-model="quickForm.nama_ibu">
                    </div>

                    <div class="col-md-4">
                      <label class="form-label small fw-bold mb-1">Jenis Kelamin <span class="text-danger">*</span></label>
                      <select class="form-select form-select-sm" v-model="quickForm.jk" required>
                        <option value="L">Laki-laki</option>
                        <option value="P">Perempuan</option>
                      </select>
                    </div>
                    <div class="col-md-4">
                      <label class="form-label small fw-bold mb-1">Tanggal Lahir <span class="text-danger">*</span></label>
                      <input type="date" class="form-control form-control-sm" v-model="quickForm.tgl_lahir" required>
                    </div>
                    <div class="col-md-4">
                      <label class="form-label small fw-bold mb-1">Tempat Lahir</label>
                      <input type="text" class="form-control form-control-sm" v-model="quickForm.tmp_lahir">
                    </div>

                    <div class="col-md-6">
                      <label class="form-label small fw-bold mb-1">Provinsi <span class="text-danger">*</span></label>
                      <v-select
                        v-model="quickForm.provinsi_kode"
                        :options="wilayahOptions.provinsi"
                        :reduce="p => p.code"
                        :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                        placeholder="Pilih Provinsi..."
                        @update:modelValue="onQuickProvinsiChange"
                        class="bg-white rounded"
                      />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label small fw-bold mb-1">Kabupaten / Kota <span class="text-danger">*</span></label>
                      <v-select
                        v-model="quickForm.kabupaten_kode"
                        :options="wilayahOptions.kabupaten"
                        :reduce="k => k.code"
                        :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                        placeholder="Pilih Kabupaten..."
                        @update:modelValue="onQuickKabupatenChange"
                        :disabled="!quickForm.provinsi_kode"
                        class="bg-white rounded"
                      />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label small fw-bold mb-1">Kecamatan <span class="text-danger">*</span></label>
                      <v-select
                        v-model="quickForm.kecamatan_kode"
                        :options="wilayahOptions.kecamatan"
                        :reduce="k => k.code"
                        :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                        placeholder="Pilih Kecamatan..."
                        @update:modelValue="onQuickKecamatanChange"
                        :disabled="!quickForm.kabupaten_kode"
                        class="bg-white rounded"
                      />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label small fw-bold mb-1">Kelurahan / Desa <span class="text-danger">*</span></label>
                      <v-select
                        v-model="quickForm.kelurahan_kode"
                        :options="wilayahOptions.kelurahan"
                        :reduce="k => k.code"
                        :get-option-label="opt => typeof opt === 'object' ? `${opt.code} - ${opt.name}` : opt"
                        placeholder="Pilih Kelurahan..."
                        :disabled="!quickForm.kecamatan_kode"
                        class="bg-white rounded"
                      />
                    </div>

                    <div class="col-md-2">
                      <label class="form-label small fw-bold mb-1">RT</label>
                      <input type="text" class="form-control form-control-sm" v-model="quickForm.rt">
                    </div>
                    <div class="col-md-2">
                      <label class="form-label small fw-bold mb-1">RW</label>
                      <input type="text" class="form-control form-control-sm" v-model="quickForm.rw">
                    </div>
                    <div class="col-md-4">
                      <label class="form-label small fw-bold mb-1">No. HP / Telepon</label>
                      <input type="text" class="form-control form-control-sm" v-model="quickForm.no_tlp">
                    </div>
                    <div class="col-md-4">
                      <label class="form-label small fw-bold mb-1">Alamat Detail</label>
                      <input type="text" class="form-control form-control-sm" v-model="quickForm.alamat">
                    </div>
                  </div>
                </div>
              </div>

              <div class="modal-footer px-0 pb-0 pt-3 border-0 bg-transparent">
                <button type="button" class="btn btn-sm btn-light border" @click="closeQuickIhsModal">Batal</button>
                <button type="submit" class="btn btn-sm btn-success px-4" :disabled="quickSubmitting">
                  <span v-if="quickSubmitting" class="spinner-border spinner-border-sm me-1"></span>
                  <i v-else class="fas fa-check-circle me-1"></i> Generate IHS &amp; Sync Encounter
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import satuSehatService from '@/services/satuSehatService'
import publicWilayahService from '@/services/publicWilayahService'
import dayjs from 'dayjs'
import Swal from 'sweetalert2'
import { Modal } from 'bootstrap'

export default {
  name: 'SatuSehatEncounterView',
  data() {
    return {
      items: [],
      loading: false,
      filters: {
        tgl_awal: dayjs().format('YYYY-MM-DD'),
        tgl_akhir: dayjs().format('YYYY-MM-DD'),
        status: '',
        keyword: ''
      },
      syncLoading: false,
      syncSingleLoading: '',
      generatingIhsRawat: '',
      quickIhsModal: null,
      quickIhsMode: 'nik',
      quickIhsReason: '',
      quickSubmitting: false,
      quickSearchingBaby: false,
      quickBabySearchResults: [],
      quickRawPatient: null,
      quickForm: {
        no_rawat: '',
        no_rkm_medis: '',
        no_ktp: '',
        nik_ibu: '',
        nm_pasien: '',
        nama_ibu: '',
        tgl_lahir_ibu: '',
        jk: 'L',
        tgl_lahir: '',
        tmp_lahir: '',
        stts_nikah: 'BELUM MENIKAH',
        no_tlp: '',
        alamat: '',
        multiple_birth: 0,
        provinsi_kode: '',
        kabupaten_kode: '',
        kecamatan_kode: '',
        kelurahan_kode: '',
        rt: '000',
        rw: '000'
      },
      wilayahOptions: {
        provinsi: [],
        kabupaten: [],
        kecamatan: [],
        kelurahan: []
      },
      pagination: {
        current_page: 1,
        last_page: 1,
        total: 0,
        from: 0,
        to: 0
      }
    }
  },
  computed: {
    displayedPages() {
      let pages = [];
      let start = Math.max(1, this.pagination.current_page - 2);
      let end = Math.min(this.pagination.last_page, start + 4);
      
      if (end - start < 4) {
        start = Math.max(1, end - 4);
      }
      
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      return pages;
    }
  },
  mounted() {
    this.quickIhsModal = new Modal(document.getElementById('encounterQuickIhsModal'))
    this.loadQuickProvinces()
    this.fetchData()
  },
  methods: {
    async fetchData(resetPage = false) {
      if (resetPage) this.pagination.current_page = 1;
      
      this.loading = true;
      try {
        const response = await satuSehatService.getEncounter({
          tglAwal: this.filters.tgl_awal,
          tglAkhir: this.filters.tgl_akhir,
          status: this.filters.status,
          keyword: this.filters.keyword,
          page: this.pagination.current_page
        });
        
        if (response.data && response.data.data) {
          this.items = response.data.data.data;
          this.pagination = {
            current_page: response.data.data.current_page,
            last_page: response.data.data.last_page,
            total: response.data.data.total,
            from: response.data.data.from,
            to: response.data.data.to
          };
        }
      } catch (error) {
        console.error('Error fetching satusehat encounter data:', error);
      } finally {
        this.loading = false;
      }
    },
    changePage(page) {
      if (page >= 1 && page <= this.pagination.last_page && page !== this.pagination.current_page) {
        this.pagination.current_page = page;
        this.fetchData();
      }
    },
    async handleSync() {
      const result = await Swal.fire({
        title: 'Konfirmasi Sinkronisasi',
        text: `Apakah Anda yakin ingin mengirim data SatuSehat untuk periode ${this.filters.tgl_awal} s/d ${this.filters.tgl_akhir}?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ya, Kirim!',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#198754'
      });

      if (result.isConfirmed) {
        this.syncLoading = true;
        try {
          const response = await satuSehatService.syncEncounter({
            tglAwal: this.filters.tgl_awal,
            tglAkhir: this.filters.tgl_akhir,
            resource: 'all'
          });

          if (response.data && response.data.success) {
            Swal.fire({
                title: 'Berhasil',
                text: response.data.message || 'Sinkronisasi berhasil dijalankan',
                icon: 'success',
                timer: 3000
            });
            this.fetchData(true);
          } else {
            Swal.fire('Gagal', (response.data && response.data.message) || 'Terjadi kesalahan saat sinkronisasi', 'error');
          }
        } catch (error) {
          console.error('Error syncing SatuSehat data:', error);
          const errorMsg = error.response && error.response.data && error.response.data.message 
            ? error.response.data.message 
            : 'Terjadi kesalahan pada server';
          Swal.fire('Error', errorMsg, 'error');
        } finally {
          this.syncLoading = false;
        }
      }
    },
    isNikError(msg) {
      if (!msg) return false
      return String(msg).toLowerCase().includes('nik pasien')
    },
    async quickGenerateIhsRow(item) {
      this.generatingIhsRawat = item.no_rawat
      try {
        const res = await satuSehatService.quickGenerateIhs({
          no_rkm_medis: item.no_rkm_medis,
          no_rawat: item.no_rawat
        })
        if (res.data?.success) {
          Swal.fire({
            icon: 'success',
            title: 'IHS & Encounter Berhasil!',
            text: res.data.message,
            timer: 3500
          })
          this.fetchData()
        } else if (res.data?.need_manual) {
          this.openQuickManualModal(item, res.data)
        } else {
          Swal.fire('Gagal', res.data?.message || 'Gagal generate IHS pasien', 'error')
        }
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Terjadi kesalahan saat generate IHS'
        Swal.fire('Error', msg, 'error')
      } finally {
        this.generatingIhsRawat = ''
      }
    },
    async loadQuickProvinces() {
      try {
        this.wilayahOptions.provinsi = await publicWilayahService.getProvinces()
      } catch (err) {
        console.error('Load provinces error:', err)
      }
    },
    async openQuickManualModal(item, resData) {
      const p = resData.patient || item
      this.quickRawPatient = p
      this.quickIhsMode = resData.manual_tab === 'babies' ? 'bayi' : 'nik'
      this.quickIhsReason = resData.message || ''
      this.quickBabySearchResults = []

      const alamat = (this.quickIhsMode === 'bayi' ? (p.alamat_ibu_simrs || p.alamat) : p.alamat) || ''
      const rtRwMatch = alamat.match(/(\d{1,3})\/(\d{1,3})/)
      const cleanName = String(p.nm_pasien || '')
        .replace(/[,]?\s*(AN|BY|TN|NY|SDR|SDRY|NN)\.?$/i, '')
        .replace(/[,]?\s*(TN|NY|SDR|NN)\b/gi, '')
        .trim()

      const nikPasien = String(p.no_ktp || '').replace(/\D/g, '')
      const nikIbu = String(p.nik_ibu_simrs || '').replace(/\D/g, '')

      this.quickForm = {
        no_rawat: item.no_rawat,
        no_rkm_medis: p.no_rkm_medis || item.no_rkm_medis,
        no_ktp: nikPasien,
        nik_ibu: nikIbu.length === 16 ? nikIbu : '',
        nm_pasien: this.quickIhsMode === 'bayi' ? String(p.nm_pasien || '').trim() : (cleanName || String(p.nm_pasien || '').trim()),
        nama_ibu: p.nama_ibu_simrs || p.nm_ibu || '',
        tgl_lahir_ibu: p.tgl_lahir_ibu_simrs || '',
        jk: p.jk || 'L',
        tgl_lahir: p.tgl_lahir || '',
        tmp_lahir: p.tmp_lahir || '',
        stts_nikah: p.stts_nikah || 'BELUM MENIKAH',
        no_tlp: (this.quickIhsMode === 'bayi' ? (p.tlp_ibu_simrs || p.no_tlp) : p.no_tlp) || '',
        alamat,
        multiple_birth: 0,
        provinsi_kode: '',
        kabupaten_kode: '',
        kecamatan_kode: '',
        kelurahan_kode: '',
        rt: rtRwMatch ? rtRwMatch[1].padStart(3, '0') : '000',
        rw: rtRwMatch ? rtRwMatch[2].padStart(3, '0') : '000'
      }
      this.wilayahOptions.kabupaten = []
      this.wilayahOptions.kecamatan = []
      this.wilayahOptions.kelurahan = []
      this.quickIhsModal.show()

      const nikForWilayah = this.quickIhsMode === 'bayi' ? this.quickForm.nik_ibu : this.quickForm.no_ktp
      if (nikForWilayah && nikForWilayah.length === 16) {
        await this.autoFillQuickWilayah(nikForWilayah, p.nm_kel)
      }
    },
    closeQuickIhsModal() {
      this.quickIhsModal.hide()
    },
    async autoFillQuickWilayah(nik, localKel) {
      try {
        const provId = nik.substring(0, 2)
        const kabCode = `${provId}.${nik.substring(2, 4)}`
        const kecCode = `${kabCode}.${nik.substring(4, 6)}`

        this.quickForm.provinsi_kode = provId
        await this.onQuickProvinsiChange(provId)

        this.quickForm.kabupaten_kode = kabCode
        const regency = this.wilayahOptions.kabupaten.find(k => k.code === kabCode)
        if (regency && !this.quickForm.tmp_lahir) {
          this.quickForm.tmp_lahir = regency.name.replace(/^(KABUPATEN|KOTA)\s+/i, '')
        }
        await this.onQuickKabupatenChange(kabCode)

        this.quickForm.kecamatan_kode = kecCode
        await this.onQuickKecamatanChange(kecCode)

        if (localKel) {
          const searchName = String(localKel).trim().toUpperCase()
          const match = this.wilayahOptions.kelurahan.find(v => {
            const apiName = v.name.trim().toUpperCase()
            return apiName === searchName || apiName.includes(searchName) || searchName.includes(apiName)
          })
          if (match) this.quickForm.kelurahan_kode = match.code
        }
      } catch (err) {
        console.error('Quick AutoFill Wilayah Error:', err)
      }
    },
    async onQuickProvinsiChange(val) {
      this.quickForm.kabupaten_kode = ''
      this.quickForm.kecamatan_kode = ''
      this.quickForm.kelurahan_kode = ''
      this.wilayahOptions.kabupaten = []
      if (val) this.wilayahOptions.kabupaten = await publicWilayahService.getRegencies(val)
    },
    async onQuickKabupatenChange(val) {
      this.quickForm.kecamatan_kode = ''
      this.quickForm.kelurahan_kode = ''
      this.wilayahOptions.kecamatan = []
      if (val) this.wilayahOptions.kecamatan = await publicWilayahService.getDistricts(val)
    },
    async onQuickKecamatanChange(val) {
      this.quickForm.kelurahan_kode = ''
      this.wilayahOptions.kelurahan = []
      if (val) this.wilayahOptions.kelurahan = await publicWilayahService.getVillages(val)
    },
    async searchQuickBabyOnSatuSehat() {
      const cleanNik = String(this.quickForm.nik_ibu || '').replace(/\D/g, '')
      if (cleanNik.length !== 16) {
        Swal.fire('Perhatian', 'NIK Ibu harus 16 digit angka.', 'warning')
        return
      }
      this.quickSearchingBaby = true
      try {
        const res = await satuSehatService.searchBabyByMotherNik({
          nik_ibu: cleanNik,
          tgl_lahir: this.quickForm.tgl_lahir || undefined
        })
        this.quickBabySearchResults = res.data?.data || []
        if (!this.quickBabySearchResults.length) {
          Swal.fire({ icon: 'info', title: 'Belum ditemukan di SATUSEHAT', text: 'Silakan lanjut klik Generate IHS & Sync Encounter.', timer: 2500, showConfirmButton: false })
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.quickSearchingBaby = false
      }
    },
    async submitQuickManualIhs(existingIhs = '') {
      if (!existingIhs && (!this.quickForm.provinsi_kode || !this.quickForm.kabupaten_kode || !this.quickForm.kecamatan_kode || !this.quickForm.kelurahan_kode)) {
        Swal.fire('Perhatian', 'Provinsi, Kabupaten/Kota, Kecamatan, dan Kelurahan wajib dipilih.', 'warning')
        return
      }
      this.quickSubmitting = true
      try {
        const prov = this.wilayahOptions.provinsi.find(p => p.code === this.quickForm.provinsi_kode)
        const kab = this.wilayahOptions.kabupaten.find(k => k.code === this.quickForm.kabupaten_kode)
        const kec = this.wilayahOptions.kecamatan.find(k => k.code === this.quickForm.kecamatan_kode)
        const kel = this.wilayahOptions.kelurahan.find(k => k.code === this.quickForm.kelurahan_kode)
        const cleanAddr = String(this.quickForm.alamat || '').replace(/[\s,]+(RT|RW)?\s*\d{1,3}[/\s-]*(RW)?\s*\d{1,3}.*$/i, '').trim()

        const basePayload = {
          ...this.quickForm,
          alamat: cleanAddr || this.quickForm.alamat,
          provinsi_kode: String(this.quickForm.provinsi_kode || '').replace(/\./g, ''),
          kabupaten_kode: String(this.quickForm.kabupaten_kode || '').replace(/\./g, ''),
          kecamatan_kode: String(this.quickForm.kecamatan_kode || '').replace(/\./g, ''),
          kelurahan_kode: String(this.quickForm.kelurahan_kode || '').replace(/\./g, ''),
          provinsi_nama: prov ? prov.name : '',
          kabupaten_nama: kab ? kab.name : '',
          kecamatan_nama: kec ? kec.name : '',
          kelurahan_nama: kel ? kel.name : ''
        }

        let regRes
        if (this.quickIhsMode === 'bayi') {
          regRes = await satuSehatService.registerBabyPatient({
            ...basePayload,
            nik_ibu: String(this.quickForm.nik_ibu || '').replace(/\D/g, ''),
            existing_ihs_number: existingIhs || undefined,
            send_related_person: true
          })
        } else {
          regRes = await satuSehatService.registerPatient({
            ...basePayload,
            no_ktp: String(this.quickForm.no_ktp || '').replace(/\D/g, '')
          })
        }

        if (!regRes.data?.success) {
          Swal.fire('Gagal', regRes.data?.message || 'Gagal mendaftarkan pasien ke SATUSEHAT', 'error')
          return
        }

        // Langsung sync Encounter untuk no_rawat ini!
        const encRes = await satuSehatService.syncEncounter({ noRawat: this.quickForm.no_rawat })
        this.closeQuickIhsModal()
        await this.fetchData()

        if (encRes.data?.success) {
          Swal.fire('Berhasil!', `IHS pasien berhasil dibuat & ${encRes.data.message}`, 'success')
        } else {
          Swal.fire('IHS Berhasil Dibuat', encRes.data?.message || 'IHS tersimpan, silakan cek status Encounter.', 'info')
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || err.message, 'error')
      } finally {
        this.quickSubmitting = false
      }
    },
    async syncSingle(noRawat) {
      this.syncSingleLoading = noRawat;
      try {
        const response = await satuSehatService.syncEncounter({
          noRawat: noRawat
        });

        if (response.data && response.data.success) {
          Swal.fire({
            title: 'Berhasil',
            text: response.data.message || 'Sinkronisasi kunjungan berhasil',
            icon: 'success',
            timer: 3000
          });
          this.fetchData();
        } else {
          Swal.fire(
            'Gagal', 
            (response.data && response.data.message) || 'Terjadi kesalahan saat sinkronisasi', 
            'error'
          );
          this.fetchData();
        }
      } catch (error) {
        console.error('Error syncing single SatuSehat encounter:', error);
        const errorMsg = error.response && error.response.data && error.response.data.message 
          ? error.response.data.message 
          : 'Terjadi kesalahan pada server';
        Swal.fire('Error', errorMsg, 'error');
        this.fetchData();
      } finally {
        this.syncSingleLoading = '';
      }
    }
  }
}
</script>

<style scoped>
.table-custom th {
  background-color: #f8f9fa;
  color: #6c757d;
  font-weight: 600;
  text-transform: uppercase;
  font-size: 0.75rem;
  letter-spacing: 0.5px;
  border-bottom: 2px solid #e9ecef;
  white-space: nowrap;
}

.table-custom td {
  vertical-align: middle;
}

.badge-soft-danger {
  background-color: rgba(220, 53, 69, 0.08) !important;
  color: #dc3545 !important;
  border: 1px solid rgba(220, 53, 69, 0.2) !important;
  padding: 0.4rem 0.75rem !important;
  font-size: 0.72rem !important;
  font-weight: 700 !important;
  border-radius: 8px !important;
  letter-spacing: 0.5px;
}

.badge-soft-warning {
  background-color: rgba(245, 158, 11, 0.08) !important;
  color: #d97706 !important;
  border: 1px solid rgba(245, 158, 11, 0.2) !important;
  padding: 0.4rem 0.75rem !important;
  font-size: 0.72rem !important;
  font-weight: 700 !important;
  border-radius: 8px !important;
  letter-spacing: 0.5px;
}

.badge-soft-info {
  background-color: rgba(13, 202, 240, 0.08) !important;
  color: #0dcaf0 !important;
  border: 1px solid rgba(13, 202, 240, 0.2) !important;
  padding: 0.4rem 0.75rem !important;
  font-size: 0.72rem !important;
  font-weight: 700 !important;
  border-radius: 8px !important;
  letter-spacing: 0.5px;
}

.badge-id-success {
  background-color: rgba(25, 135, 84, 0.08);
  color: #198754;
  border: 1px solid rgba(25, 135, 84, 0.15);
  padding: 0.35rem 0.7rem;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
}

.badge-id-pending {
  background-color: rgba(108, 117, 125, 0.08);
  color: #6c757d;
  border: 1px solid rgba(108, 117, 125, 0.15);
  padding: 0.35rem 0.7rem;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.error-text-box {
  font-size: 0.7rem;
  line-height: 1.4;
  background-color: rgba(220, 53, 69, 0.04);
  padding: 0.4rem 0.6rem;
  border-radius: 8px;
  border: 1px solid rgba(220, 53, 69, 0.1);
  color: #dc3545;
  font-weight: 600;
  word-break: break-word;
}

.btn-sync-row {
  background-color: rgba(94, 114, 228, 0.08);
  color: #5e72e4;
  border: 1px solid rgba(94, 114, 228, 0.15);
  padding: 0.35rem 0.75rem;
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.75rem;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s ease;
}

.btn-sync-row:hover:not(:disabled) {
  background-color: #5e72e4;
  color: white;
  border-color: #5e72e4;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(94, 114, 228, 0.25);
}

.btn-sync-row:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.btn-generate-ihs {
  background-color: #ecfdf5;
  color: #059669;
  border: 1px solid #a7f3d0;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 0.32rem 0.65rem;
  border-radius: 8px;
  white-space: nowrap;
  transition: all 0.15s ease;
}
.btn-generate-ihs:hover:not(:disabled) {
  background-color: #059669;
  color: #ffffff;
  border-color: #059669;
}
</style>
