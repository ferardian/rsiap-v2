<template>
  <div class="surat-pemesanan-page">
    <!-- Header -->
    <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
      <div>
        <h5 class="mb-0 fw-bold text-dark d-flex align-items-center gap-2">
          <span class="header-icon-badge">
            <i class="fas fa-file-signature"></i>
          </span>
          <span>Surat Pemesanan Obat, Alkes &amp; BHP Medis (SP)</span>
        </h5>
        <p class="text-muted mb-0 mt-1" style="font-size: 0.78rem;">
          Farmasi / Surat Pemesanan — Alur InventorySuratPemesanan &amp; DlgCariSuratPemesanan
        </p>
      </div>
      <div class="d-flex align-items-center gap-2 flex-wrap">
        <div class="modern-tab-switcher" role="tablist">
          <button
            type="button"
            class="modern-tab-btn"
            :class="{ active: activeTab === 'input' }"
            @click="activeTab = 'input'"
          >
            <i class="fas fa-plus-circle"></i>
            <span>{{ editingNoPemesanan ? 'Edit Surat Pemesanan' : 'Input Surat Pemesanan' }}</span>
          </button>
          <button
            type="button"
            class="modern-tab-btn"
            :class="{ active: activeTab === 'riwayat' }"
            @click="switchToRiwayat"
          >
            <i class="fas fa-history"></i>
            <span>Cari &amp; Riwayat SP</span>
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== TAB 1: INPUT / EDIT SURAT PEMESANAN ==================== -->
    <div v-show="activeTab === 'input'">
      <!-- Banner Mode Edit -->
      <div
        v-if="editingNoPemesanan"
        class="alert alert-warning border-warning d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 px-3 mb-3 shadow-sm"
      >
        <div class="small">
          <i class="fas fa-edit me-2"></i>
          <strong>Mode Edit Surat Pemesanan: <code>{{ editingNoPemesanan }}</code></strong>
          <span class="ms-2 text-dark">Hanya SP berstatus <strong>Proses Pesan</strong> yang belum masuk penerimaan yang dapat diubah.</span>
        </div>
        <button type="button" class="btn btn-sm btn-outline-dark fw-semibold" @click="cancelEditSp">
          <i class="fas fa-times me-1"></i> Batal Edit
        </button>
      </div>

      <!-- Informasi Header SP -->
      <div class="card shadow-sm mb-3 border">
        <div class="card-header bg-white border-bottom py-2 px-3">
          <h6 class="text-uppercase fw-bold text-dark mb-0" style="font-size: 0.78rem; letter-spacing: 0.03em;">
            <i class="fas fa-file-alt text-primary me-1"></i> Informasi Surat Pemesanan
          </h6>
        </div>
        <div class="card-body py-3 px-3">
          <div class="row g-2">
            <div class="col-md-3">
              <label class="form-label compact-label mb-1">No. Pemesanan (SP) <span class="text-danger">*</span></label>
              <div class="input-group input-group-sm">
                <input
                  v-model="form.no_pemesanan"
                  type="text"
                  class="form-control"
                  :readonly="!!editingNoPemesanan"
                  placeholder="SPM261207001"
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  :disabled="!!editingNoPemesanan"
                  @click="fetchAutoNomor"
                  title="Generate No. SP Otomatis"
                >
                  <i class="fas fa-magic"></i> Auto
                </button>
              </div>
            </div>

            <div class="col-md-2">
              <label class="form-label compact-label mb-1">Tanggal Pesan <span class="text-danger">*</span></label>
              <input
                v-model="form.tanggal"
                type="date"
                class="form-control form-control-sm"
                @change="!editingNoPemesanan && fetchAutoNomor()"
              />
            </div>

            <div class="col-md-4">
              <label class="form-label compact-label mb-1">Supplier / PBF <span class="text-danger">*</span></label>
              <v-select
                v-model="form.kode_suplier"
                :options="suppliers"
                label="nama_suplier"
                :reduce="s => s.kode_suplier"
                placeholder="-- Pilih Supplier --"
                :append-to-body="true"
              />
            </div>

            <div class="col-md-3">
              <label class="form-label compact-label mb-1">Petugas / Apoteker <span class="text-danger">*</span></label>
              <v-select
                v-model="form.nip"
                :options="petugasList"
                label="nama"
                :reduce="p => p.nip"
                placeholder="-- Pilih Petugas --"
                :append-to-body="true"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Detail Item SP -->
      <div class="card shadow-sm border mb-3">
        <div class="card-header bg-white border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 px-3">
          <h6 class="text-uppercase fw-bold text-dark mb-0" style="font-size: 0.78rem; letter-spacing: 0.03em;">
            <i class="fas fa-boxes text-primary me-1"></i> Daftar Item Dipesan ({{ items.length }})
          </h6>
          <button type="button" class="btn btn-sm btn-primary fw-semibold py-1 px-2" style="font-size: 0.78rem;" @click="openBarangModal">
            <i class="fas fa-plus me-1"></i> Tambah Obat / Alkes
          </button>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light">
              <tr>
                <th style="width: 36px;">No</th>
                <th>Nama Obat / Alkes</th>
                <th style="width: 110px;">Satuan</th>
                <th style="width: 90px;" class="text-end">Qty</th>
                <th style="width: 130px;" class="text-end">Harga Pesan</th>
                <th style="width: 85px;" class="text-end">Disk (%)</th>
                <th style="width: 120px;" class="text-end">Subtotal</th>
                <th style="width: 130px;" class="text-end">Total</th>
                <th style="width: 48px;" class="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="items.length === 0">
                <td colspan="9" class="text-center py-4 text-muted">
                  <i class="fas fa-clipboard-list fa-2x mb-2 opacity-25"></i>
                  <div>Belum ada item obat. Klik <strong>Tambah Obat / Alkes</strong> untuk mulai membuat Surat Pemesanan.</div>
                </td>
              </tr>
              <tr v-for="(item, idx) in items" :key="item.kode_brng + '-' + idx">
                <td class="text-center text-muted">{{ idx + 1 }}</td>
                <td>
                  <div class="fw-semibold text-dark">{{ item.nama_brng }}</div>
                  <div class="text-muted" style="font-size: 0.72rem;">
                    {{ item.kode_brng }}
                    <span v-if="item.jumlah2 && item.jumlah2 !== item.jumlah" class="badge bg-info-subtle text-info-emphasis ms-1">
                      = {{ item.jumlah2 }} {{ item.kode_sat_kecil }}
                    </span>
                  </div>
                </td>
                <td>
                  <select v-model="item.kode_sat" class="form-select form-select-sm" @change="recalculate">
                    <option :value="item.kode_sat_kecil">{{ item.kode_sat_kecil }}</option>
                    <option
                      v-if="item.kode_satbesar && item.kode_satbesar !== item.kode_sat_kecil"
                      :value="item.kode_satbesar"
                    >
                      {{ item.kode_satbesar }} (isi {{ item.isi }})
                    </option>
                  </select>
                </td>
                <td>
                  <input
                    v-model.number="item.jumlah"
                    type="number"
                    min="1"
                    step="any"
                    class="form-control form-control-sm text-end"
                    @input="recalculate"
                  />
                </td>
                <td>
                  <input
                    v-model.number="item.h_pesan"
                    type="number"
                    min="0"
                    step="any"
                    class="form-control form-control-sm text-end"
                    @input="recalculate"
                  />
                </td>
                <td>
                  <input
                    v-model.number="item.dis"
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    class="form-control form-control-sm text-end"
                    @input="recalculate"
                  />
                </td>
                <td class="text-end font-monospace text-muted">{{ formatRupiah(item.subtotal) }}</td>
                <td class="text-end font-monospace fw-bold text-dark">{{ formatRupiah(item.total) }}</td>
                <td class="text-center">
                  <button type="button" class="btn btn-sm btn-outline-danger py-0 px-1" @click="removeItem(idx)" title="Hapus Baris">
                    <i class="fas fa-times"></i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Ringkasan & Tombol Simpan -->
      <div class="row justify-content-end">
        <div class="col-md-5 col-lg-4">
          <div class="card shadow-sm border">
            <div class="card-body py-3 px-3 small">
              <div class="d-flex justify-content-between mb-1 text-muted">
                <span>Subtotal Bruto</span>
                <span>Rp {{ formatRupiah(form.total1) }}</span>
              </div>
              <div class="d-flex justify-content-between mb-2 text-danger">
                <span>Total Diskon</span>
                <span>- Rp {{ formatRupiah(form.potongan) }}</span>
              </div>
              <div class="d-flex justify-content-between pt-2 border-top mb-2 fw-semibold">
                <span class="text-muted">Dasar Pengenaan Pajak (DPP)</span>
                <span>Rp {{ formatRupiah(form.total2) }}</span>
              </div>
              <div class="d-flex justify-content-between align-items-center mb-2 text-muted">
                <div class="d-flex align-items-center">
                  <span>PPN (%)</span>
                  <input
                    v-model.number="ppnPercent"
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    class="form-control form-control-sm mx-2 text-center"
                    style="width: 60px;"
                    @input="recalculate"
                  />
                </div>
                <span class="fw-semibold">+ Rp {{ formatRupiah(form.ppn) }}</span>
              </div>
              <div class="d-flex justify-content-between align-items-center mb-2 text-muted">
                <span>Biaya Meterai</span>
                <div class="d-flex align-items-center justify-content-end">
                  <span class="me-1">+ Rp</span>
                  <input
                    v-model.number="form.meterai"
                    type="number"
                    min="0"
                    class="form-control form-control-sm text-end"
                    style="width: 90px;"
                    @input="recalculate"
                  />
                </div>
              </div>
              <div class="d-flex justify-content-between align-items-center pt-2 mt-2" style="border-top: 2px dashed #dee2e6;">
                <span class="fw-bold text-dark">ESTIMASI TAGIHAN</span>
                <span class="fw-bold text-primary fs-6">Rp {{ formatRupiah(form.tagihan) }}</span>
              </div>

              <div class="d-flex gap-2 mt-3 pt-2 border-top">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary fw-semibold px-3"
                  :disabled="saving"
                  @click="editingNoPemesanan ? cancelEditSp() : resetFormInput()"
                >
                  <i class="fas me-1" :class="editingNoPemesanan ? 'fa-times' : 'fa-undo'"></i>
                  {{ editingNoPemesanan ? 'Batal' : 'Reset' }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm flex-grow-1 fw-semibold py-2 shadow-sm"
                  :class="editingNoPemesanan ? 'btn-warning text-dark' : 'btn-success'"
                  :disabled="saving"
                  @click="saveSp"
                >
                  <span v-if="saving" class="spinner-border spinner-border-sm me-1"></span>
                  <i v-else class="fas fa-save me-1"></i>
                  {{ editingNoPemesanan ? 'Simpan Perubahan SP' : 'Simpan Surat Pemesanan' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== TAB 2: CARI & RIWAYAT SURAT PEMESANAN ==================== -->
    <div v-show="activeTab === 'riwayat'">
      <!-- KPI Cards -->
      <div class="row g-2 mb-3">
        <div class="col-6 col-md-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body py-2 px-3">
              <div class="text-muted small">Total SP (Filter)</div>
              <div class="fs-4 fw-bold text-dark">{{ historySummary.total_sp }}</div>
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body py-2 px-3">
              <div class="text-muted small">Proses Pesan</div>
              <div class="fs-4 fw-bold text-warning-emphasis">{{ historySummary.proses_pesan }}</div>
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body py-2 px-3">
              <div class="text-muted small">Sudah Datang</div>
              <div class="fs-4 fw-bold text-success">{{ historySummary.sudah_datang }}</div>
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body py-2 px-3">
              <div class="text-muted small">Total Estimasi Tagihan</div>
              <div class="fs-5 fw-bold text-primary">Rp {{ formatRupiah(historySummary.total_tagihan) }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body py-2 px-3">
          <div class="row g-2 align-items-end">
            <div class="col-md-2 col-6">
              <label class="form-label small text-muted mb-1">Tanggal Awal</label>
              <input v-model="historyFilters.tgl_awal" type="date" class="form-control form-control-sm" />
            </div>
            <div class="col-md-2 col-6">
              <label class="form-label small text-muted mb-1">Tanggal Akhir</label>
              <input v-model="historyFilters.tgl_akhir" type="date" class="form-control form-control-sm" />
            </div>
            <div class="col-md-3">
              <label class="form-label small text-muted mb-1">Supplier</label>
              <v-select
                v-model="historyFilters.kode_suplier"
                :options="suppliers"
                label="nama_suplier"
                :reduce="s => s.kode_suplier"
                placeholder="Semua Supplier"
                :append-to-body="true"
              />
            </div>
            <div class="col-md-2">
              <label class="form-label small text-muted mb-1">Status</label>
              <select v-model="historyFilters.status" class="form-select form-select-sm">
                <option value="">Semua Status</option>
                <option value="Proses Pesan">Proses Pesan</option>
                <option value="Sudah Datang">Sudah Datang</option>
              </select>
            </div>
            <div class="col-md-2">
              <label class="form-label small text-muted mb-1">Cari SP / Obat</label>
              <input
                v-model="historyFilters.q"
                type="text"
                class="form-control form-control-sm"
                placeholder="No. SP / Obat..."
                @keyup.enter="fetchHistory(1)"
              />
            </div>
            <div class="col-md-1 d-grid">
              <button type="button" class="btn btn-sm btn-primary" :disabled="loadingHistory" @click="fetchHistory(1)">
                <i class="fas fa-search"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- History Table -->
      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light">
              <tr>
                <th>No. Pemesanan</th>
                <th>Tanggal</th>
                <th>Supplier</th>
                <th>Petugas</th>
                <th class="text-center">Item</th>
                <th class="text-end">Tagihan</th>
                <th>Status</th>
                <th class="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loadingHistory">
                <td colspan="8" class="text-center py-4 text-muted">
                  <span class="spinner-border spinner-border-sm me-2"></span> Memuat riwayat Surat Pemesanan...
                </td>
              </tr>
              <tr v-else-if="historyList.length === 0">
                <td colspan="8" class="text-center py-4 text-muted">Tidak ada Surat Pemesanan pada filter ini.</td>
              </tr>
              <tr v-else v-for="row in historyList" :key="row.no_pemesanan">
                <td>
                  <div class="fw-bold text-primary">{{ row.no_pemesanan }}</div>
                  <div v-if="row.faktur_terkait?.length" class="text-success" style="font-size: 0.72rem;">
                    <i class="fas fa-link me-1"></i>Faktur: {{ row.faktur_terkait.join(', ') }}
                  </div>
                </td>
                <td class="text-nowrap">{{ row.tanggal }}</td>
                <td class="fw-semibold">{{ row.nama_suplier || row.kode_suplier }}</td>
                <td>{{ row.nama_petugas || row.nip }}</td>
                <td class="text-center">
                  <span class="badge bg-light text-dark border">{{ row.item_count }}</span>
                </td>
                <td class="text-end font-monospace fw-bold">Rp {{ formatRupiah(row.tagihan) }}</td>
                <td>
                  <span
                    class="badge cursor-pointer"
                    :class="row.status === 'Sudah Datang' ? 'bg-success' : 'bg-warning text-dark'"
                    title="Klik untuk ubah status"
                    @click="toggleStatus(row)"
                  >
                    {{ row.status }}
                  </span>
                </td>
                <td class="text-center text-nowrap">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-info me-1"
                    title="Lihat Detail SP"
                    @click="viewSpDetail(row.no_pemesanan)"
                  >
                    <i class="fas fa-eye"></i>
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary me-1"
                    title="Cetak Surat Pemesanan"
                    @click="printSp(row.no_pemesanan)"
                  >
                    <i class="fas fa-print"></i>
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-warning me-1"
                    :disabled="row.status === 'Sudah Datang' || (row.faktur_terkait?.length > 0)"
                    title="Edit Surat Pemesanan"
                    @click="startEditSp(row)"
                  >
                    <i class="fas fa-edit"></i>
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger"
                    :disabled="row.status === 'Sudah Datang' || (row.faktur_terkait?.length > 0)"
                    title="Hapus Surat Pemesanan"
                    @click="deleteSp(row)"
                  >
                    <i class="fas fa-trash-alt"></i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="historyPagination.last_page > 1" class="card-footer bg-white d-flex justify-content-between align-items-center small">
          <span>Hal {{ historyPagination.current_page }} dari {{ historyPagination.last_page }} (Total {{ historyPagination.total }})</span>
          <div class="btn-group btn-group-sm">
            <button class="btn btn-outline-secondary" :disabled="historyPagination.current_page <= 1" @click="fetchHistory(historyPagination.current_page - 1)">Prev</button>
            <button class="btn btn-outline-secondary" :disabled="historyPagination.current_page >= historyPagination.last_page" @click="fetchHistory(historyPagination.current_page + 1)">Next</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL CARI BARANG ==================== -->
    <div v-if="showBarangModal" class="modal fade show" style="display: block; background: rgba(0,0,0,0.5);" tabindex="-1" @click.self="showBarangModal = false">
      <div class="modal-dialog modal-lg modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header bg-primary text-white py-2">
            <h6 class="modal-title mb-0"><i class="fas fa-search me-2"></i>Cari Master Obat / Alkes / BHP</h6>
            <button type="button" class="btn-close btn-close-white" @click="showBarangModal = false"></button>
          </div>
          <div class="modal-body">
            <div class="input-group input-group-sm mb-3">
              <input
                v-model="searchQuery"
                type="text"
                class="form-control"
                placeholder="Ketik nama obat atau kode barang lalu tekan Enter..."
                @keyup.enter="searchBarang"
              />
              <button class="btn btn-primary" type="button" :disabled="loadingSearch" @click="searchBarang">
                <span v-if="loadingSearch" class="spinner-border spinner-border-sm me-1"></span>
                Cari
              </button>
            </div>
            <div class="table-responsive">
              <table class="table table-hover table-sm align-middle small">
                <thead class="table-light">
                  <tr>
                    <th>Kode</th>
                    <th>Nama Barang</th>
                    <th>Satuan</th>
                    <th class="text-end">Harga Beli</th>
                    <th class="text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="searchResults.length === 0">
                    <td colspan="5" class="text-center py-3 text-muted">Ketik kata kunci dan klik Cari.</td>
                  </tr>
                  <tr v-for="brg in searchResults" :key="brg.kode_brng">
                    <td class="text-muted">{{ brg.kode_brng }}</td>
                    <td class="fw-semibold">{{ brg.nama_brng }}</td>
                    <td>{{ brg.kode_sat }} <small v-if="brg.kode_satbesar && brg.kode_satbesar !== brg.kode_sat" class="text-muted">/ {{ brg.kode_satbesar }} ({{ brg.isi }})</small></td>
                    <td class="text-end font-monospace">Rp {{ formatRupiah(brg.h_beli || brg.dasar || 0) }}</td>
                    <td class="text-center">
                      <button type="button" class="btn btn-xs btn-success" @click="selectBarang(brg)">
                        <i class="fas fa-plus me-1"></i>Pilih
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL DETAIL SP ==================== -->
    <div v-if="showDetailModal && selectedSp" class="modal fade show" style="display: block; background: rgba(0,0,0,0.5);" tabindex="-1" @click.self="showDetailModal = false">
      <div class="modal-dialog modal-xl modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header bg-light py-2">
            <div>
              <h6 class="modal-title mb-0 fw-bold">
                <i class="fas fa-file-signature text-primary me-2"></i>
                Detail Surat Pemesanan: {{ selectedSp.no_pemesanan }}
              </h6>
              <div class="small text-muted">
                Tanggal: {{ selectedSp.tanggal }} · Supplier: <strong>{{ selectedSp.nama_suplier }}</strong> · Petugas: {{ selectedSp.nama_petugas || selectedSp.nip }}
              </div>
            </div>
            <div class="d-flex align-items-center gap-2">
              <button type="button" class="btn btn-sm btn-outline-secondary" @click="printSp(selectedSp.no_pemesanan)">
                <i class="fas fa-print me-1"></i>Cetak SP
              </button>
              <button type="button" class="btn-close" @click="showDetailModal = false"></button>
            </div>
          </div>
          <div class="modal-body">
            <div v-if="selectedSp.faktur_terkait?.length" class="alert alert-success py-2 px-3 small mb-3">
              <i class="fas fa-check-circle me-2"></i>
              <strong>Sudah diterima pada Faktur Penerimaan:</strong>
              <span v-for="f in selectedSp.faktur_terkait" :key="f.no_faktur" class="badge bg-success ms-2">
                {{ f.no_faktur }} ({{ f.tgl_pesan }} · {{ f.status }})
              </span>
            </div>

            <div class="table-responsive">
              <table class="table table-bordered table-sm align-middle small">
                <thead class="table-light">
                  <tr>
                    <th class="text-center">No</th>
                    <th>Kode</th>
                    <th>Nama Obat / Alkes</th>
                    <th>Satuan</th>
                    <th class="text-end">Qty</th>
                    <th class="text-end">Harga Pesan</th>
                    <th class="text-end">Disk (%)</th>
                    <th class="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(d, i) in selectedSp.details" :key="i">
                    <td class="text-center">{{ i + 1 }}</td>
                    <td>{{ d.kode_brng }}</td>
                    <td class="fw-semibold">{{ d.nama_brng }}</td>
                    <td>{{ d.nama_satuan || d.kode_sat }}</td>
                    <td class="text-end font-monospace">{{ d.jumlah }}</td>
                    <td class="text-end font-monospace">Rp {{ formatRupiah(d.h_pesan) }}</td>
                    <td class="text-end font-monospace">{{ d.dis }}%</td>
                    <td class="text-end font-monospace fw-bold">Rp {{ formatRupiah(d.total) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="row justify-content-end mt-2">
              <div class="col-md-4 small">
                <div class="d-flex justify-content-between"><span>DPP:</span><span>Rp {{ formatRupiah(selectedSp.total2) }}</span></div>
                <div class="d-flex justify-content-between"><span>PPN:</span><span>Rp {{ formatRupiah(selectedSp.ppn) }}</span></div>
                <div class="d-flex justify-content-between"><span>Meterai:</span><span>Rp {{ formatRupiah(selectedSp.meterai) }}</span></div>
                <div class="d-flex justify-content-between fw-bold border-top pt-1 mt-1 text-primary">
                  <span>Total Tagihan:</span><span>Rp {{ formatRupiah(selectedSp.tagihan) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import Swal from 'sweetalert2'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import api from '@/services/api'

const dateToISO = (d) => d.toISOString().slice(0, 10)
const formatRupiah = (val) => Math.round(Number(val || 0)).toLocaleString('id-ID')

// Tabs & Attributes
const activeTab = ref('input')
const suppliers = ref([])
const petugasList = ref([])
const hospitalSetting = ref({})

// Tab 1: Form SP
const editingNoPemesanan = ref(null)
const saving = ref(false)
const ppnPercent = ref(0)
const items = ref([])
const form = reactive({
  no_pemesanan: '',
  tanggal: dateToISO(new Date()),
  kode_suplier: '',
  nip: '',
  total1: 0,
  potongan: 0,
  total2: 0,
  ppn: 0,
  meterai: 0,
  tagihan: 0,
})

// Modal Cari Barang
const showBarangModal = ref(false)
const searchQuery = ref('')
const searchResults = ref([])
const loadingSearch = ref(false)

// Tab 2: History SP
const loadingHistory = ref(false)
const historyList = ref([])
const historySummary = ref({ total_sp: 0, proses_pesan: 0, sudah_datang: 0, total_tagihan: 0 })
const historyPagination = ref({ current_page: 1, last_page: 1, total: 0 })
const historyFilters = reactive({
  tgl_awal: dateToISO(new Date(new Date().setDate(new Date().getDate() - 30))),
  tgl_akhir: dateToISO(new Date()),
  kode_suplier: '',
  status: '',
  q: '',
})

// Modal Detail SP
const showDetailModal = ref(false)
const selectedSp = ref(null)

// Fetch Attributes & Auto Nomor
const fetchAttributes = async () => {
  try {
    const { data } = await api.get('/farmasi/surat-pemesanan/attributes')
    if (data?.success) {
      suppliers.value = data.data.suppliers || []
      petugasList.value = data.data.petugas || []
      hospitalSetting.value = data.data.setting || {}
    }
  } catch (err) {
    console.error('Gagal memuat atribut SP:', err)
  }
}

const fetchAutoNomor = async () => {
  try {
    const { data } = await api.get('/farmasi/surat-pemesanan/auto-nomor', {
      params: { tanggal: form.tanggal }
    })
    if (data?.success && data.no_pemesanan) {
      form.no_pemesanan = data.no_pemesanan
    }
  } catch (err) {
    console.error('Gagal generate auto nomor SP:', err)
  }
}

// Item Calculations
const recalculate = () => {
  let subtotalRaw = 0
  let discountSum = 0

  items.value.forEach(item => {
    if (!item.jumlah || item.jumlah < 0.01) item.jumlah = 1
    if (!item.h_pesan || item.h_pesan < 0) item.h_pesan = 0
    if (!item.dis || item.dis < 0) item.dis = 0

    if (item.kode_satbesar && item.kode_sat === item.kode_satbesar && item.kode_sat !== item.kode_sat_kecil) {
      item.jumlah2 = item.jumlah * Number(item.isi || 1)
    } else {
      item.jumlah2 = item.jumlah
    }

    const sub = item.jumlah * item.h_pesan
    const disc = sub * (item.dis / 100)
    item.subtotal = sub
    item.besardis = disc
    item.total = sub - disc

    subtotalRaw += sub
    discountSum += disc
  })

  form.total1 = subtotalRaw
  form.potongan = discountSum
  form.total2 = subtotalRaw - discountSum
  form.ppn = (Number(ppnPercent.value || 0) / 100) * form.total2
  form.tagihan = form.total2 + form.ppn + Number(form.meterai || 0)
}

const openBarangModal = () => {
  showBarangModal.value = true
}

const searchBarang = async () => {
  if (!searchQuery.value.trim()) return
  loadingSearch.value = true
  try {
    const { data } = await api.get('/farmasi/databarang', {
      params: { q: searchQuery.value.trim(), per_page: 25 }
    })
    searchResults.value = data?.data?.data || []
  } catch (err) {
    Swal.fire('Error', 'Gagal mencari data barang.', 'error')
  } finally {
    loadingSearch.value = false
  }
}

const selectBarang = (brg) => {
  if (items.value.some(i => i.kode_brng === brg.kode_brng)) {
    Swal.fire('Info', 'Barang tersebut sudah ada di daftar pesanan.', 'info')
    return
  }
  items.value.push({
    kode_brng: brg.kode_brng,
    nama_brng: brg.nama_brng,
    kode_sat: brg.kode_sat,
    kode_sat_kecil: brg.kode_sat,
    kode_satbesar: brg.kode_satbesar || brg.kode_sat,
    isi: Number(brg.isi || 1),
    jumlah: 1,
    jumlah2: 1,
    h_pesan: Number(brg.h_beli || brg.dasar || 0),
    dis: 0,
    besardis: 0,
    subtotal: 0,
    total: 0,
  })
  recalculate()
}

const removeItem = (idx) => {
  items.value.splice(idx, 1)
  recalculate()
}

const resetFormInput = async () => {
  editingNoPemesanan.value = null
  items.value = []
  form.tanggal = dateToISO(new Date())
  form.kode_suplier = ''
  form.meterai = 0
  ppnPercent.value = 0
  recalculate()
  await fetchAutoNomor()
}

const cancelEditSp = async () => {
  await resetFormInput()
  activeTab.value = 'riwayat'
}

const saveSp = async () => {
  if (!form.no_pemesanan || !form.tanggal || !form.kode_suplier || !form.nip) {
    Swal.fire('Validasi', 'No. Pemesanan, Tanggal, Supplier, dan Petugas wajib diisi.', 'warning')
    return
  }
  if (items.value.length === 0) {
    Swal.fire('Validasi', 'Tambahkan minimal 1 item obat/alkes.', 'warning')
    return
  }

  saving.value = true
  try {
    const payload = { ...form, details: items.value }
    if (editingNoPemesanan.value) {
      const { data } = await api.put('/farmasi/surat-pemesanan/update', payload)
      await Swal.fire('Berhasil', data.message || 'Surat Pemesanan berhasil diperbarui.', 'success')
      await resetFormInput()
      activeTab.value = 'riwayat'
      fetchHistory(historyPagination.value.current_page)
    } else {
      const { data } = await api.post('/farmasi/surat-pemesanan', payload)
      await Swal.fire('Berhasil', data.message || 'Surat Pemesanan berhasil disimpan.', 'success')
      await resetFormInput()
    }
  } catch (err) {
    Swal.fire('Error', err.response?.data?.message || 'Gagal menyimpan Surat Pemesanan.', 'error')
  } finally {
    saving.value = false
  }
}

// Tab 2 Actions
const switchToRiwayat = () => {
  activeTab.value = 'riwayat'
  fetchHistory(1)
}

const fetchHistory = async (page = 1) => {
  loadingHistory.value = true
  try {
    const { data } = await api.get('/farmasi/surat-pemesanan', {
      params: { ...historyFilters, page, limit: 15 }
    })
    if (data?.success) {
      historySummary.value = data.summary || historySummary.value
      const paged = data.data || {}
      historyList.value = paged.data || []
      historyPagination.value = {
        current_page: paged.current_page || 1,
        last_page: paged.last_page || 1,
        total: paged.total || 0,
      }
    }
  } catch (err) {
    Swal.fire('Error', 'Gagal memuat riwayat Surat Pemesanan.', 'error')
  } finally {
    loadingHistory.value = false
  }
}

const viewSpDetail = async (noPemesanan) => {
  try {
    const { data } = await api.get('/farmasi/surat-pemesanan/detail', {
      params: { no_pemesanan: noPemesanan }
    })
    if (data?.success) {
      selectedSp.value = data.data
      showDetailModal.value = true
    }
  } catch (err) {
    Swal.fire('Error', 'Gagal memuat detail Surat Pemesanan.', 'error')
  }
}

const startEditSp = async (row) => {
  try {
    const { data } = await api.get('/farmasi/surat-pemesanan/detail', {
      params: { no_pemesanan: row.no_pemesanan }
    })
    if (!data?.success) return
    const sp = data.data
    editingNoPemesanan.value = sp.no_pemesanan
    form.no_pemesanan = sp.no_pemesanan
    form.tanggal = sp.tanggal
    form.kode_suplier = sp.kode_suplier
    form.nip = sp.nip
    form.meterai = Number(sp.meterai || 0)
    ppnPercent.value = Number(sp.total2 || 0) > 0 && Number(sp.ppn || 0) > 0
      ? Math.round((Number(sp.ppn) / Number(sp.total2)) * 10000) / 100
      : 0

    items.value = (sp.details || []).map(d => ({
      kode_brng: d.kode_brng,
      nama_brng: d.nama_brng || d.kode_brng,
      kode_sat: d.kode_sat,
      kode_sat_kecil: d.kode_sat_kecil || d.kode_sat,
      kode_satbesar: d.kode_satbesar || d.kode_sat,
      isi: Number(d.isi || 1),
      jumlah: Number(d.jumlah || 1),
      jumlah2: Number(d.jumlah2 || d.jumlah || 1),
      h_pesan: Number(d.h_pesan || 0),
      dis: Number(d.dis || 0),
      besardis: Number(d.besardis || 0),
      subtotal: Number(d.subtotal || 0),
      total: Number(d.total || 0),
    }))
    recalculate()
    activeTab.value = 'input'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    Swal.fire('Error', 'Gagal membuka mode edit SP.', 'error')
  }
}

const toggleStatus = async (row) => {
  const nextStatus = row.status === 'Sudah Datang' ? 'Proses Pesan' : 'Sudah Datang'
  const confirm = await Swal.fire({
    title: `Ubah Status ${row.no_pemesanan}?`,
    text: `Status akan diubah menjadi "${nextStatus}".`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Ya, Ubah',
    cancelButtonText: 'Batal',
  })
  if (!confirm.isConfirmed) return

  try {
    const { data } = await api.patch('/farmasi/surat-pemesanan/status', {
      no_pemesanan: row.no_pemesanan,
      status: nextStatus,
    })
    if (data?.success) {
      row.status = nextStatus
      fetchHistory(historyPagination.value.current_page)
    }
  } catch (err) {
    Swal.fire('Error', err.response?.data?.message || 'Gagal mengubah status SP.', 'error')
  }
}

const deleteSp = async (row) => {
  const confirm = await Swal.fire({
    title: `Hapus SP ${row.no_pemesanan}?`,
    text: 'Data Surat Pemesanan beserta daftar itemnya akan dihapus permanen.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#dc3545',
    confirmButtonText: 'Ya, Hapus',
    cancelButtonText: 'Batal',
  })
  if (!confirm.isConfirmed) return

  try {
    const { data } = await api.delete('/farmasi/surat-pemesanan/delete', {
      params: { no_pemesanan: row.no_pemesanan }
    })
    if (data?.success) {
      Swal.fire({ icon: 'success', title: 'Terhapus', text: data.message, timer: 1500, showConfirmButton: false })
      fetchHistory(historyPagination.value.current_page)
    }
  } catch (err) {
    Swal.fire('Error', err.response?.data?.message || 'Gagal menghapus Surat Pemesanan.', 'error')
  }
}

const printSp = async (noPemesanan) => {
  try {
    const { data } = await api.get('/farmasi/surat-pemesanan/detail', {
      params: { no_pemesanan: noPemesanan }
    })
    if (!data?.success) return
    const sp = data.data
    const rs = hospitalSetting.value || {}

    const rowsHtml = (sp.details || []).map((d, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td>${d.kode_brng}</td>
        <td>${d.nama_brng || ''}</td>
        <td style="text-align:center;">${d.nama_satuan || d.kode_sat}</td>
        <td style="text-align:right;">${d.jumlah}</td>
        <td style="text-align:right;">Rp ${formatRupiah(d.h_pesan)}</td>
        <td style="text-align:right;">${d.dis}%</td>
        <td style="text-align:right;">Rp ${formatRupiah(d.total)}</td>
      </tr>
    `).join('')

    const win = window.open('', '_blank', 'width=900,height=700')
    if (!win) return
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Surat Pemesanan - ${sp.no_pemesanan}</title>
        <style>
          body { font-family: Arial, sans-serif; font-size: 12px; color: #222; padding: 24px; }
          .kop { text-align: center; border-bottom: 2px solid #222; padding-bottom: 8px; margin-bottom: 16px; }
          .kop h2 { margin: 0; font-size: 16px; }
          .kop p { margin: 2px 0; font-size: 11px; }
          .title { text-align: center; font-weight: bold; font-size: 14px; text-decoration: underline; margin-bottom: 12px; }
          .meta { width: 100%; margin-bottom: 12px; }
          .meta td { padding: 2px 4px; vertical-align: top; }
          table.items { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
          table.items th, table.items td { border: 1px solid #444; padding: 5px 6px; }
          table.items th { background: #f2f2f2; }
          .totals { width: 280px; margin-left: auto; border-collapse: collapse; }
          .totals td { padding: 3px 6px; }
          .sign { margin-top: 36px; width: 100%; }
          .sign td { text-align: center; width: 50%; }
        </style>
      </head>
      <body>
        <div class="kop">
          <h2>${rs.nama_instansi || 'RUMAH SAKIT'}</h2>
          <p>${rs.alamat_instansi || ''} ${rs.kabupaten || ''} ${rs.propinsi || ''}</p>
          <p>Telp: ${rs.kontak || '-'} | Email: ${rs.email || '-'}</p>
        </div>
        <div class="title">SURAT PEMESANAN OBAT / ALKES / BHP MEDIS</div>
        <table class="meta">
          <tr>
            <td style="width:15%;">No. Pemesanan</td><td style="width:35%;">: <strong>${sp.no_pemesanan}</strong></td>
            <td style="width:15%;">Kepada Yth.</td><td style="width:35%;">: <strong>${sp.nama_suplier || sp.kode_suplier}</strong></td>
          </tr>
          <tr>
            <td>Tanggal</td><td>: ${sp.tanggal}</td>
            <td>Alamat</td><td>: ${sp.alamat_suplier || '-'} ${sp.kota_suplier || ''}</td>
          </tr>
          <tr>
            <td>Status</td><td>: ${sp.status}</td>
            <td>Telp</td><td>: ${sp.telp_suplier || '-'}</td>
          </tr>
        </table>
        <table class="items">
          <thead>
            <tr>
              <th style="width:30px;">No</th>
              <th>Kode</th>
              <th>Nama Obat / Alkes</th>
              <th>Satuan</th>
              <th>Jumlah</th>
              <th>Harga</th>
              <th>Diskon</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <table class="totals">
          <tr><td>DPP</td><td style="text-align:right;">Rp ${formatRupiah(sp.total2)}</td></tr>
          <tr><td>PPN</td><td style="text-align:right;">Rp ${formatRupiah(sp.ppn)}</td></tr>
          <tr><td>Meterai</td><td style="text-align:right;">Rp ${formatRupiah(sp.meterai)}</td></tr>
          <tr style="font-weight:bold; border-top:1px solid #333;"><td>Total Tagihan</td><td style="text-align:right;">Rp ${formatRupiah(sp.tagihan)}</td></tr>
        </table>
        <table class="sign">
          <tr>
            <td>Mengetahui,<br/><br/><br/><br/>( _______________________ )</td>
            <td>Pemesan / Apoteker,<br/><br/><br/><br/><strong>${sp.nama_petugas || sp.nip || '_______________________'}</strong></td>
          </tr>
        </table>
      </body>
      </html>
    `)
    win.document.close()
    win.focus()
    setTimeout(() => win.print(), 250)
  } catch (err) {
    Swal.fire('Error', 'Gagal menyiapkan cetak Surat Pemesanan.', 'error')
  }
}

onMounted(async () => {
  await fetchAttributes()
  await fetchAutoNomor()
})
</script>

<style scoped>
.surat-pemesanan-page {
  padding-bottom: 1.5rem;
}
.header-icon-badge {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
}
.modern-tab-switcher {
  display: inline-flex;
  background: #f1f5f9;
  padding: 4px;
  border-radius: 10px;
  gap: 4px;
}
.modern-tab-btn {
  border: 0;
  background: transparent;
  color: #475569;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 6px 14px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.15s ease;
}
.modern-tab-btn.active {
  background: #fff;
  color: #1d4ed8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.compact-label {
  font-size: 0.76rem;
  font-weight: 600;
  color: #475569;
}
.cursor-pointer {
  cursor: pointer;
}
.btn-xs {
  padding: 0.15rem 0.45rem;
  font-size: 0.75rem;
}
</style>
