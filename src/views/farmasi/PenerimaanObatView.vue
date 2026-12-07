<template>
  <div class="penerimaan-obat-page">
    <!-- Header -->
    <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
      <div>
        <h5 class="mb-0 fw-bold text-dark d-flex align-items-center gap-2">
          <span class="header-icon-badge">
            <i class="fas fa-pills"></i>
          </span>
          <span>Penerimaan Obat (Faktur Pembelian)</span>
        </h5>
        <p class="text-muted mb-0 mt-1" style="font-size: 0.78rem;">Farmasi / Penerimaan Obat — Alur DlgPemesanan &amp; DlgCariPemesanan</p>
      </div>
      <div class="d-flex align-items-center gap-2 flex-wrap">
        <div class="modern-tab-switcher" role="tablist">
          <button
            type="button"
            class="modern-tab-btn"
            :class="{ active: activeTab === 'input' }"
            @click="activeTab = 'input'"
          >
            <i class="fas fa-file-invoice"></i>
            <span>Input Penerimaan</span>
          </button>
          <button
            type="button"
            class="modern-tab-btn"
            :class="{ active: activeTab === 'riwayat' }"
            @click="switchToRiwayat"
          >
            <i class="fas fa-history"></i>
            <span>Cari &amp; Riwayat Faktur</span>
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== TAB 1: INPUT PENERIMAAN (DlgPemesanan) ==================== -->
    <div v-show="activeTab === 'input'">
      <!-- Banner Mode Edit Faktur -->
      <div
        v-if="editingNoFaktur"
        class="alert alert-warning border-warning d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 px-3 mb-3 shadow-sm"
      >
        <div class="small">
          <i class="fas fa-edit me-2"></i>
          <strong>Mode Edit Faktur: <code>{{ editingNoFaktur }}</code></strong>
          <span class="ms-2 text-dark">
            Perubahan Qty akan menyesuaikan stok gudang sebesar <strong>selisih (delta)</strong>, dan perubahan harga/PPN/diskon otomatis membalik &amp; mencatat ulang jurnal akuntansi.
          </span>
        </div>
        <button type="button" class="btn btn-sm btn-outline-dark fw-semibold" @click="cancelEditFaktur">
          <i class="fas fa-times me-1"></i> Batal Edit
        </button>
      </div>

      <!-- Informasi Faktur Form -->
      <div class="card shadow-sm mb-3 border">
        <div class="card-header bg-white border-bottom py-2 px-3 d-flex justify-content-between align-items-center">
          <h6 class="text-uppercase fw-bold text-dark mb-0" style="font-size: 0.78rem; letter-spacing: 0.03em;">
            <i class="fas fa-file-alt text-primary me-1"></i> Informasi Faktur &amp; Pengiriman
          </h6>
          <button type="button" class="btn btn-sm btn-outline-primary fw-semibold py-1 px-2" style="font-size: 0.75rem;" @click="openSpModal">
            <i class="fas fa-download me-1"></i> Ambil dari Surat Pemesanan (SP)
          </button>
        </div>
        <div class="card-body py-3 px-3">
          <div class="row g-2">
            <!-- Col 1 -->
            <div class="col-md-4">
              <div class="mb-2">
                <label class="form-label compact-label mb-1">No. Faktur <span class="text-danger">*</span></label>
                <div class="input-group input-group-sm">
                  <input v-model="form.no_faktur" type="text" class="form-control" :readonly="!!editingNoFaktur" placeholder="Contoh: PB20261206001">
                  <button type="button" class="btn btn-outline-secondary" :disabled="!!editingNoFaktur" @click="fetchAutoNomor" title="Generate No. Faktur Otomatis">
                    <i class="fas fa-magic"></i> Auto
                  </button>
                </div>
              </div>
              <div class="mb-2">
                <label class="form-label compact-label mb-1">No. Order / SP <span class="text-danger">*</span></label>
                <div class="input-group input-group-sm">
                  <input v-model="form.no_order" type="text" class="form-control" placeholder="Contoh: SPM20261206001">
                  <button type="button" class="btn btn-outline-primary" @click="openSpModal" title="Pilih Surat Pemesanan">
                    <i class="fas fa-search"></i>
                  </button>
                </div>
              </div>
              <div class="mb-0">
                <label class="form-label compact-label mb-1">Status Pembayaran Awal</label>
                <select v-model="form.status" class="form-select form-select-sm" :disabled="!!editingNoFaktur">
                  <option value="Belum Dibayar">Belum Dibayar</option>
                  <option value="Titip Faktur">Titip Faktur</option>
                  <option value="Belum Lunas">Belum Lunas</option>
                  <option value="Sudah Dibayar">Sudah Dibayar</option>
                </select>
              </div>
            </div>

            <!-- Col 2 -->
            <div class="col-md-4">
              <div class="mb-2">
                <label class="form-label compact-label mb-1">Pilih Supplier <span class="text-danger">*</span></label>
                <v-select
                  v-model="form.kode_suplier"
                  :reduce="sup => sup.kode_suplier"
                  label="nama_suplier"
                  :options="suppliers"
                  placeholder="-- Pilih Supplier --"
                  :append-to-body="true"
                />
              </div>
              <div class="mb-2">
                <label class="form-label compact-label mb-1">Gudang / Lokasi Tujuan <span class="text-danger">*</span></label>
                <v-select
                  v-model="form.kd_bangsal"
                  :reduce="gudang => gudang.kd_bangsal"
                  label="nm_bangsal"
                  :options="bangsal_pkp"
                  placeholder="-- Pilih Gudang Tujuan --"
                  :append-to-body="true"
                />
              </div>
              <div class="mb-0">
                <label class="form-label compact-label mb-1">Petugas Penerima <span class="text-danger">*</span></label>
                <v-select
                  v-model="form.nip"
                  :reduce="ptg => ptg.nip"
                  label="nama"
                  :options="petugasList"
                  placeholder="-- Pilih Petugas --"
                  :append-to-body="true"
                />
              </div>
            </div>

            <!-- Col 3 -->
            <div class="col-md-4">
              <div class="row g-2 mb-2">
                <div class="col-6">
                  <label class="form-label compact-label mb-1">Tgl Datang / Pesan <span class="text-danger">*</span></label>
                  <input v-model="form.tgl_pesan" type="date" class="form-control form-control-sm">
                </div>
                <div class="col-6">
                  <label class="form-label compact-label mb-1">Tgl Faktur <span class="text-danger">*</span></label>
                  <input v-model="form.tgl_faktur" type="date" class="form-control form-control-sm">
                </div>
              </div>
              <div class="mb-2">
                <label class="form-label compact-label mb-1">Tgl Jatuh Tempo <span class="text-danger">*</span></label>
                <input v-model="form.tgl_tempo" type="date" class="form-control form-control-sm">
              </div>
              <div class="text-muted mt-1" style="font-size: 0.72rem;">
                <i class="fas fa-info-circle me-1"></i> Stok riil (<code>jumlah2</code>) &amp; riwayat dimutasikan ke gudang tujuan.
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Details Table -->
      <div class="card shadow-sm border mb-3">
        <div class="card-header bg-white border-bottom d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 py-2 px-3">
          <h6 class="text-uppercase fw-bold text-dark mb-0" style="font-size: 0.78rem; letter-spacing: 0.03em;">
            <i class="fas fa-boxes text-primary me-1"></i> Detail Item Diterima ({{ items.length }})
          </h6>
          <div class="d-flex flex-wrap gap-2 justify-content-md-end">
            <button @click="openScanModal" class="btn btn-sm btn-warning text-dark fw-semibold py-1 px-2" style="font-size: 0.75rem;">
              <i class="fas fa-robot me-1"></i> Scan Smart Faktur
            </button>
            <button @click="openBarangModal" class="btn btn-sm btn-primary fw-semibold py-1 px-2" style="font-size: 0.75rem;">
              <i class="fas fa-plus me-1"></i> Tambah Obat / Alkes
            </button>
          </div>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light text-secondary small">
              <tr>
                <th scope="col" style="min-width: 220px;">Nama Barang / Kode</th>
                <th scope="col" class="text-center" style="width: 70px;" title="Update Harga & Kadaluarsa ke Master Databarang">Ganti Hrg</th>
                <th scope="col" style="width: 130px;">Satuan</th>
                <th scope="col" class="text-center" style="width: 110px;">Jumlah</th>
                <th scope="col" class="text-end" style="width: 140px;">Harga Pesan</th>
                <th scope="col" class="text-center" style="width: 90px;">Diskon (%)</th>
                <th scope="col" style="width: 140px;">No Batch</th>
                <th scope="col" style="width: 130px;">Kadaluarsa</th>
                <th scope="col" class="text-end text-primary" style="width: 140px;">Total</th>
                <th scope="col" class="text-center" style="width: 45px;"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="items.length === 0">
                <td colspan="10" class="text-center text-muted py-5">
                  <i class="fas fa-box-open fa-3x mb-3 text-light"></i>
                  <p class="mb-0">Belum ada item ditambahkan. Klik <strong>Ambil dari SP</strong>, <strong>Scan Smart Faktur</strong>, atau <strong>Tambah Obat</strong>.</p>
                </td>
              </tr>
              <tr v-for="(item, index) in items" :key="index">
                <td>
                  <div class="d-flex align-items-center mb-1">
                    <div class="fw-bold text-dark text-truncate d-inline-block" style="max-width: 210px;" :title="item.nama_brng">{{ item.nama_brng }}</div>
                    <span v-if="!item.kode_brng || item.is_new_item" class="badge bg-danger ms-2"><i class="fas fa-exclamation-triangle me-1"></i> Data Baru</span>
                  </div>
                  <div v-if="item.kode_brng && !item.is_new_item" class="small text-muted">
                    {{ item.kode_brng }}
                    <span v-if="item.jumlah2 && item.jumlah2 !== item.jumlah" class="badge bg-info text-dark ms-1">
                      Stok masuk: {{ item.jumlah2 }} {{ item.kode_sat_kecil || item.kode_sat }}
                    </span>
                  </div>
                  <div v-else class="small mt-1 d-flex gap-2">
                    <button class="btn btn-sm btn-outline-primary py-0 px-2 flex-grow-1" style="font-size: 0.75rem;" @click="openMappingModal(index)">
                      <i class="fas fa-search me-1"></i> Pilih Manual
                    </button>
                    <button class="btn btn-sm btn-outline-success py-0 px-2 flex-grow-1" style="font-size: 0.75rem;" @click="openTambahMaster(index)">
                      <i class="fas fa-plus me-1"></i> Tambah Baru
                    </button>
                  </div>
                </td>
                <td class="text-center">
                  <input type="checkbox" v-model="item.update_harga" class="form-check-input" title="Update h_beli, expire, &amp; harga jual ke master databarang">
                </td>
                <td>
                  <select
                    v-if="item.kode_satbesar && item.kode_satbesar !== item.kode_sat_kecil"
                    v-model="item.kode_sat"
                    @change="recalculate"
                    class="form-select form-select-sm"
                  >
                    <option :value="item.kode_sat_kecil">{{ item.kode_sat_kecil }} (x1)</option>
                    <option :value="item.kode_satbesar">{{ item.kode_satbesar }} (x{{ item.isi || 1 }})</option>
                  </select>
                  <span v-else class="badge bg-secondary">{{ item.nama_satuan || item.kode_sat }}</span>
                </td>
                <td>
                  <input type="number" min="1" v-model.number="item.jumlah" @input="recalculate" class="form-control form-control-sm text-center">
                </td>
                <td>
                  <input type="number" min="0" v-model.number="item.h_pesan" @input="recalculate" class="form-control form-control-sm text-end">
                </td>
                <td>
                  <input type="number" min="0" max="100" v-model.number="item.dis" @input="recalculate" class="form-control form-control-sm text-center">
                </td>
                <td>
                  <input type="text" v-model="item.no_batch" class="form-control form-control-sm" placeholder="No. Batch">
                </td>
                <td>
                  <input type="date" v-model="item.kadaluarsa" class="form-control form-control-sm text-muted">
                </td>
                <td class="text-end fw-bold text-dark">
                  Rp {{ formatRupiah(item.total) }}
                </td>
                <td class="text-center">
                  <button @click="removeItem(index)" class="btn btn-sm btn-link text-danger p-0" title="Hapus">
                    <i class="fas fa-trash-alt"></i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Summary Box -->
      <div class="row justify-content-end mb-4">
        <div class="col-md-5 col-lg-4">
          <div class="card shadow-sm border" style="font-size: 0.8125rem; border-right: 4px solid #0d6efd !important;">
            <div class="card-body p-3">
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">Subtotal ({{ items.length }} Item)</span>
                <span class="fw-semibold">Rp {{ formatRupiah(form.total1) }}</span>
              </div>
              <div class="d-flex justify-content-between mb-2 text-danger">
                <span>Total Potongan</span>
                <span class="fw-semibold">- Rp {{ formatRupiah(form.potongan) }}</span>
              </div>
              <div class="d-flex justify-content-between pt-2 border-top mb-2 fw-semibold">
                <span class="text-muted">Dasar Pengenaan Pajak (DPP)</span>
                <span>Rp {{ formatRupiah(form.total2) }}</span>
              </div>
              <div class="d-flex justify-content-between align-items-center mb-2 text-muted">
                <div class="d-flex align-items-center">
                  <span>PPN (%)</span>
                  <input type="number" min="0" max="100" v-model.number="ppnPercent" @input="recalculate" class="form-control form-control-sm mx-2 text-center" style="width: 56px;">
                </div>
                <span class="fw-semibold">+ Rp {{ formatRupiah(form.ppn) }}</span>
              </div>
              <div class="d-flex justify-content-between align-items-center mb-2 text-muted">
                <span>Biaya Meterai</span>
                <div class="d-flex align-items-center justify-content-end">
                  <span class="me-2">+ Rp</span>
                  <input type="number" min="0" v-model.number="form.meterai" @input="recalculate" class="form-control form-control-sm text-end" style="width: 86px;">
                </div>
              </div>
              <div class="d-flex justify-content-between align-items-center pt-2 mt-2" style="border-top: 2px dashed #dee2e6;">
                <span class="fw-bold text-dark" style="font-size: 0.9rem;">TOTAL TAGIHAN</span>
                <span class="fw-bold text-primary" style="font-size: 1.1rem;">Rp {{ formatRupiah(form.tagihan) }}</span>
              </div>
              <div class="d-flex gap-2 mt-3 pt-2 border-top">
                <button
                  type="button"
                  @click="editingNoFaktur ? cancelEditFaktur() : resetFormInput()"
                  :disabled="loading"
                  class="btn btn-sm btn-outline-secondary fw-semibold px-3"
                  style="border-radius: 8px;"
                >
                  <i class="fas me-1" :class="editingNoFaktur ? 'fa-times' : 'fa-undo'"></i>
                  {{ editingNoFaktur ? 'Batal Edit' : 'Reset' }}
                </button>
                <button
                  type="button"
                  @click="simpanTransaksi"
                  :disabled="loading"
                  class="btn btn-sm flex-grow-1 d-flex align-items-center justify-content-center fw-semibold py-2 shadow-sm"
                  :class="editingNoFaktur ? 'btn-warning text-dark' : 'btn-success'"
                  style="border-radius: 8px;"
                >
                  <span v-if="loading" class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  <i v-else class="fas fa-save me-2"></i>
                  {{ editingNoFaktur ? 'Simpan Perubahan Faktur' : 'Simpan Faktur' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== TAB 2: CARI & RIWAYAT PENERIMAAN (DlgCariPemesanan) ==================== -->
    <div v-show="activeTab === 'riwayat'">
      <!-- Summary Cards -->
      <div class="row g-3 mb-3">
        <div class="col-md-4">
          <div class="card border-0 shadow-sm">
            <div class="card-body py-3">
              <div class="text-muted small">Total Faktur (Filter)</div>
              <div class="fs-4 fw-bold text-dark">{{ historySummary.total_faktur }}</div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card border-0 shadow-sm">
            <div class="card-body py-3">
              <div class="text-muted small">Total Tagihan</div>
              <div class="fs-4 fw-bold text-primary">Rp {{ formatRupiah(historySummary.total_tagihan) }}</div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card border-0 shadow-sm">
            <div class="card-body py-3">
              <div class="text-muted small">Belum Dibayar / Hutang</div>
              <div class="fs-4 fw-bold text-danger">Rp {{ formatRupiah(historySummary.belum_dibayar) }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Filter -->
      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body">
          <div class="row g-2 align-items-end">
            <div class="col-md-2">
              <label class="form-label small text-muted mb-1">Tgl Faktur Awal</label>
              <input type="date" v-model="historyFilters.tgl_awal" class="form-control form-control-sm">
            </div>
            <div class="col-md-2">
              <label class="form-label small text-muted mb-1">Tgl Faktur Akhir</label>
              <input type="date" v-model="historyFilters.tgl_akhir" class="form-control form-control-sm">
            </div>
            <div class="col-md-2">
              <label class="form-label small text-muted mb-1">Gudang</label>
              <select v-model="historyFilters.kd_bangsal" class="form-select form-select-sm">
                <option value="">Semua Gudang</option>
                <option v-for="b in bangsal_pkp" :key="b.kd_bangsal" :value="b.kd_bangsal">{{ b.nm_bangsal }}</option>
              </select>
            </div>
            <div class="col-md-2">
              <label class="form-label small text-muted mb-1">Status</label>
              <select v-model="historyFilters.status" class="form-select form-select-sm">
                <option value="">Semua Status</option>
                <option value="Belum Dibayar">Belum Dibayar</option>
                <option value="Titip Faktur">Titip Faktur</option>
                <option value="Belum Lunas">Belum Lunas</option>
                <option value="Sudah Dibayar">Sudah Dibayar</option>
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label small text-muted mb-1">Cari No. Faktur / SP / Supplier / Obat</label>
              <input type="text" v-model="historyFilters.q" @keyup.enter="fetchHistory(1)" class="form-control form-control-sm" placeholder="Ketik kata kunci...">
            </div>
            <div class="col-md-1 d-grid">
              <button type="button" class="btn btn-sm btn-primary" @click="fetchHistory(1)" :disabled="loadingHistory">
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
                <th>No. Faktur &amp; Order</th>
                <th>Tgl Faktur / Tempo</th>
                <th>Supplier</th>
                <th>Lokasi &amp; Petugas</th>
                <th class="text-end">Tagihan</th>
                <th>Status</th>
                <th class="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loadingHistory">
                <td colspan="7" class="text-center py-4 text-muted">
                  <span class="spinner-border spinner-border-sm me-2"></span> Memuat riwayat faktur...
                </td>
              </tr>
              <tr v-else-if="historyList.length === 0">
                <td colspan="7" class="text-center py-4 text-muted">Tidak ada data penerimaan pada filter ini.</td>
              </tr>
              <tr v-else v-for="row in historyList" :key="row.no_faktur">
                <td>
                  <div class="fw-bold text-primary">{{ row.no_faktur }}</div>
                  <div class="text-muted">Order: {{ row.no_order }}</div>
                </td>
                <td>
                  <div>Faktur: {{ row.tgl_faktur }}</div>
                  <div class="text-muted">Tempo: {{ row.tgl_tempo }}</div>
                </td>
                <td class="fw-semibold">{{ row.suplier?.nama_suplier || row.kode_suplier }}</td>
                <td>
                  <div>{{ row.bangsal?.nm_bangsal || row.kd_bangsal }}</div>
                  <div class="text-muted">{{ row.petugas?.nama || row.nip }}</div>
                </td>
                <td class="text-end fw-bold">Rp {{ formatRupiah(row.tagihan) }}</td>
                <td>
                  <span
                    class="badge"
                    :class="statusBadgeClass(row.status)"
                  >
                    {{ row.status }}
                  </span>
                </td>
                <td class="text-center text-nowrap">
                  <button type="button" class="btn btn-sm btn-outline-info me-1" @click="viewFakturDetail(row.no_faktur)" title="Lihat Detail Item">
                    <i class="fas fa-eye"></i>
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-warning me-1"
                    :disabled="row.status === 'Sudah Dibayar'"
                    @click="startEditFaktur(row)"
                    :title="row.status === 'Sudah Dibayar' ? 'Faktur sudah dibayar tidak dapat diedit' : 'Edit Qty, Harga, Diskon, PPN Faktur (Koreksi Delta)'"
                  >
                    <i class="fas fa-edit"></i>
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger"
                    :disabled="row.status === 'Sudah Dibayar'"
                    @click="hapusFaktur(row)"
                    title="Hapus Faktur &amp; Kembalikan Stok"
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

    <!-- ==================== MODALS ==================== -->
    <!-- Modal Pilih Surat Pemesanan (SP) -->
    <div v-if="showSpModal" class="modal fade show" style="display: block; background-color: rgba(0,0,0,0.5);" tabindex="-1">
      <div class="modal-dialog modal-xl modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header bg-primary text-white">
            <h5 class="modal-title"><i class="fas fa-file-alt me-2"></i>Pilih Surat Pemesanan Medis (SP)</h5>
            <button type="button" class="btn-close btn-close-white" @click="showSpModal = false"></button>
          </div>
          <div class="modal-body">
            <div class="input-group mb-3">
              <input type="text" v-model="spSearch" @keyup.enter="fetchSpList" class="form-control" placeholder="Cari No. Pemesanan atau Nama Supplier...">
              <button class="btn btn-primary" type="button" @click="fetchSpList" :disabled="loadingSp">
                <i class="fas fa-search me-1"></i> Cari
              </button>
            </div>
            <div class="table-responsive">
              <table class="table table-hover table-sm align-middle small">
                <thead class="table-light">
                  <tr>
                    <th>No. Pemesanan</th>
                    <th>Tanggal</th>
                    <th>Supplier</th>
                    <th>Status</th>
                    <th class="text-center">Item</th>
                    <th class="text-end">Tagihan SP</th>
                    <th class="text-end">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="loadingSp">
                    <td colspan="7" class="text-center py-4"><span class="spinner-border spinner-border-sm me-2"></span> Memuat Surat Pemesanan...</td>
                  </tr>
                  <tr v-else-if="spList.length === 0">
                    <td colspan="7" class="text-center py-4 text-muted">Tidak ada Surat Pemesanan ditemukan.</td>
                  </tr>
                  <tr v-else v-for="sp in spList" :key="sp.no_pemesanan">
                    <td class="fw-bold text-primary">{{ sp.no_pemesanan }}</td>
                    <td>{{ sp.tanggal }}</td>
                    <td>{{ sp.nama_suplier || sp.kode_suplier }}</td>
                    <td><span class="badge bg-info text-dark">{{ sp.status }}</span></td>
                    <td class="text-center">{{ sp.details?.length || 0 }}</td>
                    <td class="text-end fw-semibold">Rp {{ formatRupiah(sp.tagihan) }}</td>
                    <td class="text-end">
                      <button type="button" class="btn btn-sm btn-success" @click="applySp(sp)">
                        <i class="fas fa-check me-1"></i> Tarik ke Penerimaan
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

    <!-- Modal Detail Faktur Riwayat -->
    <div v-if="showDetailModal && selectedFaktur" class="modal fade show" style="display: block; background-color: rgba(15,23,42,0.55);" tabindex="-1">
      <div class="modal-dialog modal-xl modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg" style="border-radius: 12px; overflow: hidden;">
          <div class="modal-header bg-white border-bottom py-2 px-3 d-flex justify-content-between align-items-center">
            <div class="d-flex align-items-center gap-2">
              <span class="header-icon-badge" style="width: 28px; height: 28px; font-size: 0.8rem;">
                <i class="fas fa-file-invoice"></i>
              </span>
              <div>
                <h6 class="modal-title fw-bold text-dark mb-0 d-flex align-items-center gap-2" style="font-size: 0.92rem;">
                  <span>Detail Faktur: {{ selectedFaktur.no_faktur }}</span>
                  <span class="badge" style="font-size: 0.7rem;" :class="statusBadgeClass(selectedFaktur.status)">{{ selectedFaktur.status }}</span>
                </h6>
              </div>
            </div>
            <button type="button" class="btn-close" @click="closeDetailModal"></button>
          </div>

          <div class="modal-body p-3 small">
            <!-- Metadata Cards -->
            <div class="row g-2 mb-3 p-2.5 rounded border bg-light" style="font-size: 0.78rem;">
              <div class="col-6 col-md-3">
                <div class="text-muted" style="font-size: 0.7rem;">No. Order / SP</div>
                <div class="fw-semibold text-dark">{{ selectedFaktur.no_order || '-' }}</div>
              </div>
              <div class="col-6 col-md-3">
                <div class="text-muted" style="font-size: 0.7rem;">Supplier</div>
                <div class="fw-semibold text-dark">{{ selectedFaktur.suplier?.nama_suplier || '-' }}</div>
              </div>
              <div class="col-6 col-md-3">
                <div class="text-muted" style="font-size: 0.7rem;">Gudang Tujuan</div>
                <div class="fw-semibold text-dark">{{ selectedFaktur.bangsal?.nm_bangsal || '-' }}</div>
              </div>
              <div class="col-6 col-md-3">
                <div class="text-muted" style="font-size: 0.7rem;">Petugas Penerima</div>
                <div class="fw-semibold text-dark">{{ selectedFaktur.petugas?.nama || selectedFaktur.nip || '-' }}</div>
              </div>
              <div class="col-4 col-md-3">
                <div class="text-muted" style="font-size: 0.7rem;">Tgl Datang / Pesan</div>
                <div class="fw-semibold text-dark">{{ selectedFaktur.tgl_pesan || '-' }}</div>
              </div>
              <div class="col-4 col-md-3">
                <div class="text-muted" style="font-size: 0.7rem;">Tgl Faktur</div>
                <div class="fw-semibold text-dark">{{ selectedFaktur.tgl_faktur || '-' }}</div>
              </div>
              <div class="col-4 col-md-3">
                <div class="text-muted" style="font-size: 0.7rem;">Tgl Jatuh Tempo</div>
                <div class="fw-semibold text-dark">{{ selectedFaktur.tgl_tempo || '-' }}</div>
              </div>
            </div>

            <div v-if="editingBatchEd" class="alert alert-warning border-warning py-2 px-3 small mb-2 d-flex align-items-center gap-2" style="font-size: 0.78rem;">
              <i class="fas fa-info-circle"></i>
              <span>Mode Edit <strong>No. Batch &amp; Tgl ED</strong> aktif (aman untuk faktur berstatus <strong>{{ selectedFaktur.status }}</strong> tanpa mengubah nominal tagihan &amp; jurnal).</span>
            </div>

            <div class="table-responsive border rounded">
              <table class="table table-hover table-sm align-middle mb-0" style="font-size: 0.78rem;">
                <thead class="table-light text-secondary">
                  <tr>
                    <th>Kode</th>
                    <th>Nama Barang</th>
                    <th>Satuan</th>
                    <th class="text-center">Jml</th>
                    <th class="text-center">Jml Kecil</th>
                    <th class="text-end">Harga</th>
                    <th class="text-center">Diskon</th>
                    <th v-if="!editingBatchEd">Batch / Tgl ED</th>
                    <template v-else>
                      <th style="width: 145px;">No. Batch</th>
                      <th style="width: 135px;">Tgl ED</th>
                      <th class="text-center" style="width: 90px;" title="Update ED ke Master Databarang">
                        <label class="d-inline-flex align-items-center gap-1 mb-0 cursor-pointer">
                          <input type="checkbox" class="form-check-input crisp-checkbox m-0" @change="toggleAllSyncEd($event.target.checked)">
                          <span>Sync ED</span>
                        </label>
                      </th>
                    </template>
                    <th class="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(d, i) in (editingBatchEd ? batchEdForm : (selectedFaktur.detail_pesan || []))" :key="i">
                    <td class="text-muted font-monospace">{{ d.kode_brng }}</td>
                    <td class="fw-semibold text-dark">{{ d.barang?.nama_brng || d.nama_brng || d.kode_brng }}</td>
                    <td><span class="badge bg-light text-dark border">{{ d.kode_sat }}</span></td>
                    <td class="text-center">{{ d.jumlah }}</td>
                    <td class="text-center">{{ d.jumlah2 }}</td>
                    <td class="text-end">Rp {{ formatRupiah(d.h_pesan) }}</td>
                    <td class="text-center">{{ d.dis }}%</td>
                    <td v-if="!editingBatchEd" class="text-nowrap">
                      <span class="badge bg-light text-dark border me-1">{{ d.no_batch || '-' }}</span>
                      <span class="badge" :class="d.kadaluarsa && d.kadaluarsa !== '0000-00-00' ? 'bg-info-subtle text-dark border' : 'bg-secondary-subtle text-muted border'">
                        {{ d.kadaluarsa && d.kadaluarsa !== '0000-00-00' ? d.kadaluarsa : 'Belum diset' }}
                      </span>
                    </td>
                    <template v-else>
                      <td><input type="text" v-model="d.no_batch" class="form-control form-control-sm" placeholder="No. Batch"></td>
                      <td><input type="date" v-model="d.kadaluarsa" class="form-control form-control-sm"></td>
                      <td class="text-center"><input type="checkbox" v-model="d.update_master_expire" class="form-check-input crisp-checkbox"></td>
                    </template>
                    <td class="text-end fw-bold text-dark">Rp {{ formatRupiah(d.total) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="modal-footer bg-light border-top py-2 px-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
            <div class="d-flex flex-wrap align-items-center gap-3 small" style="font-size: 0.78rem;">
              <span class="text-muted">DPP: <strong class="text-dark">Rp {{ formatRupiah(selectedFaktur.total2) }}</strong></span>
              <span class="text-muted">PPN: <strong class="text-dark">Rp {{ formatRupiah(selectedFaktur.ppn) }}</strong></span>
              <span class="text-muted">Meterai: <strong class="text-dark">Rp {{ formatRupiah(selectedFaktur.meterai) }}</strong></span>
              <span class="text-primary fw-bold" style="font-size: 0.9rem;">Total Tagihan: Rp {{ formatRupiah(selectedFaktur.tagihan) }}</span>
            </div>
            <div class="d-flex align-items-center gap-2">
              <template v-if="!editingBatchEd">
                <button type="button" class="btn btn-sm btn-outline-secondary px-3" @click="closeDetailModal">Tutup</button>
                <button type="button" class="btn btn-sm btn-primary fw-semibold px-3" @click="startEditBatchEd">
                  <i class="fas fa-edit me-1"></i> Edit Batch &amp; ED
                </button>
              </template>
              <template v-else>
                <button type="button" class="btn btn-sm btn-outline-secondary px-3" @click="editingBatchEd = false" :disabled="savingBatchEd">Batal</button>
                <button type="button" class="btn btn-sm btn-success fw-semibold px-3" @click="saveBatchEd" :disabled="savingBatchEd">
                  <span v-if="savingBatchEd" class="spinner-border spinner-border-sm me-1"></span>
                  <i v-else class="fas fa-save me-1"></i> Simpan Batch &amp; ED
                </button>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Smart Faktur -->
    <div v-if="showScanModal" class="modal fade show" style="display: block; background-color: rgba(0,0,0,0.5);" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header bg-warning text-dark border-bottom-0 pb-1">
            <h5 class="modal-title fw-bold"><i class="fas fa-robot me-2"></i>AI Smart Faktur</h5>
            <button type="button" class="btn-close" @click="closeScanModal" :disabled="isScanning"></button>
          </div>
          <div class="modal-body pt-4 pb-4">
            <div class="text-center mb-3">
              <p class="text-muted small">Unggah foto faktur fisik Anda, AI akan otomatis membaca nama obat, jumlah, dan harga untuk memasukkannya ke transaksi.</p>
            </div>
            <div class="upload-container text-center p-4 border rounded" :class="{'border-primary bg-light': scanPreview, 'border-dashed border-secondary': !scanPreview}" style="border-width: 2px !important; position: relative;">
              <input type="file" ref="fakturFileInput" class="d-none" accept="image/*,.pdf" @change="handleFakturFileSelect" :disabled="isScanning">
              <div v-if="!scanPreview" class="py-3 cursor-pointer" @click="triggerFileInput">
                <i class="fas fa-camera fa-3x text-secondary mb-3"></i>
                <h6 class="fw-semibold">Ambil Foto / Pilih File</h6>
                <p class="small text-muted mb-0">Sistem mendukung JPG, PNG, dan PDF.</p>
              </div>
              <div v-else>
                <img v-if="!isPdf" :src="scanPreview" class="img-fluid rounded shadow-sm mb-3" style="max-height: 200px; object-fit: contain;">
                <div v-else class="py-4 bg-white rounded mb-3 border">
                  <i class="fas fa-file-pdf fa-4x text-danger mb-2"></i>
                  <div class="small fw-bold text-dark text-truncate px-3">{{ scanFile?.name }}</div>
                </div>
                <div>
                  <button class="btn btn-sm btn-outline-danger me-2" @click="removeScanFile" :disabled="isScanning">
                    <i class="fas fa-times me-1"></i> Ganti Foto
                  </button>
                </div>
              </div>
            </div>
            <div v-if="isScanning" class="text-center mt-4">
              <div class="spinner-border text-warning mb-2" role="status"></div>
              <p class="fw-bold text-dark mb-0 animate-pulse">AI sedang bekerja...</p>
              <span class="small text-muted">Mohon menunggu, sedang menganalisa data faktur.</span>
            </div>
          </div>
          <div class="modal-footer bg-light border-top-0">
            <button type="button" class="btn btn-secondary" @click="closeScanModal" :disabled="isScanning">Batal</button>
            <button type="button" class="btn btn-warning fw-bold text-dark" @click="processScan" :disabled="!scanFile || isScanning">
              <i class="fas fa-magic me-1"></i> Proses AI Sekarang
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Cari Barang -->
    <div v-if="showModal" class="modal fade show" style="display: block; background-color: rgba(0,0,0,0.5);" tabindex="-1">
      <div class="modal-dialog modal-lg modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Cari Data Barang (Obat &amp; Alkes)</h5>
            <button type="button" class="btn-close" @click="closeBarangModal"></button>
          </div>
          <div class="modal-body">
            <div class="input-group mb-3">
              <input type="text" class="form-control" placeholder="Ketik nama atau kode barang..." v-model="searchQuery" @keyup.enter="searchBarang">
              <button class="btn btn-primary" type="button" @click="searchBarang" :disabled="loadingSearch">
                <i class="fas fa-search me-1" v-if="!loadingSearch"></i>
                <span v-else class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                Cari
              </button>
            </div>
            <div class="table-responsive">
              <table class="table table-hover table-sm border align-middle">
                <thead class="table-light">
                  <tr>
                    <th>Kode</th>
                    <th>Nama Barang</th>
                    <th>Satuan</th>
                    <th>Kategori</th>
                    <th class="text-end">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="loadingSearch">
                    <td colspan="5" class="text-center py-4">
                      <div class="spinner-border text-primary" role="status"></div>
                    </td>
                  </tr>
                  <tr v-else-if="searchResults.length === 0">
                    <td colspan="5" class="text-center py-4 text-muted">Tidak ada hasil pencarian.</td>
                  </tr>
                  <tr v-for="brg in searchResults" :key="brg.kode_brng">
                    <td>{{ brg.kode_brng }}</td>
                    <td class="fw-medium">{{ brg.nama_brng }}</td>
                    <td>{{ brg.satuan?.satuan || brg.kode_sat }}</td>
                    <td><span class="badge bg-secondary">{{ brg.kategori?.nm_kategori || '-' }}</span></td>
                    <td class="text-end">
                      <button class="btn btn-sm btn-success" @click="selectBarang(brg)">
                        <i class="fas fa-plus"></i> Pilih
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
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import api from '../../services/api'
import Swal from 'sweetalert2'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'

const dateToISO = (dateStr) => new Date(dateStr).toISOString().split('T')[0]
const activeTab = ref('input')
const loading = ref(false)

// Master Data references
const suppliers = ref([])
const bangsal_pkp = ref([])
const petugasList = ref([])

const ppnPercent = ref(11)
const items = ref([])

const form = reactive({
  no_faktur: '',
  no_order: '',
  kode_suplier: '',
  nip: '',
  kd_bangsal: '',
  tgl_pesan: dateToISO(new Date()),
  tgl_faktur: dateToISO(new Date()),
  tgl_tempo: dateToISO(new Date()),
  status: 'Belum Dibayar',
  total1: 0,
  potongan: 0,
  total2: 0,
  ppn: 0,
  meterai: 0,
  tagihan: 0
})

const fetchMasterData = async () => {
  try {
    const { data } = await api.get('/farmasi/penerimaan-obat/attributes')
    if (data.success) {
      suppliers.value = data.data.suplier || []
      bangsal_pkp.value = data.data.bangsal || []
      petugasList.value = (data.data.petugas || []).filter(p => p.nip && p.nip !== '-')
      if (!form.nip && petugasList.value.length > 0) {
        form.nip = petugasList.value[0].nip
      }
    }
  } catch (err) {
    console.error('Gagal load master data', err)
  }
}

const fetchAutoNomor = async () => {
  try {
    const { data } = await api.get('/farmasi/penerimaan-obat/auto-nomor', {
      params: { tgl_pesan: form.tgl_pesan }
    })
    if (data.success && data.no_faktur) {
      form.no_faktur = data.no_faktur
    }
  } catch (err) {
    console.error('Gagal generate auto nomor', err)
  }
}

onMounted(async () => {
  await fetchMasterData()
  if (!form.no_faktur) {
    await fetchAutoNomor()
  }
})

const formatRupiah = (val) => Number(val || 0).toLocaleString('id-ID')

// ==================== SURAT PEMESANAN (SP) ====================
const showSpModal = ref(false)
const spSearch = ref('')
const spList = ref([])
const loadingSp = ref(false)

const openSpModal = () => {
  showSpModal.value = true
  fetchSpList()
}

const fetchSpList = async () => {
  loadingSp.value = true
  try {
    const { data } = await api.get('/farmasi/penerimaan-obat/surat-pemesanan', {
      params: { q: spSearch.value }
    })
    if (data.success) {
      spList.value = data.data || []
    }
  } catch (err) {
    console.error('Gagal load SP', err)
  } finally {
    loadingSp.value = false
  }
}

const applySp = (sp) => {
  form.no_order = sp.no_pemesanan
  form.kode_suplier = sp.kode_suplier || ''
  form.meterai = Number(sp.meterai || 0)
  if (Number(sp.total2) > 0 && Number(sp.ppn) >= 0) {
    ppnPercent.value = Math.round((Number(sp.ppn) / Number(sp.total2)) * 100)
  }

  items.value = (sp.details || []).map(d => ({
    kode_brng: d.kode_brng,
    nama_brng: d.nama_brng,
    kode_sat: d.kode_sat,
    kode_sat_kecil: d.kode_sat_kecil || d.kode_sat,
    kode_satbesar: d.kode_satbesar || d.kode_sat,
    isi: Number(d.isi || 1),
    nama_satuan: d.nama_satuan || d.kode_sat,
    jumlah: Number(d.jumlah || 1),
    jumlah2: Number(d.jumlah2 || d.jumlah || 1),
    h_pesan: Number(d.h_pesan || 0),
    dis: Number(d.dis || 0),
    besardis: Number(d.besardis || 0),
    subtotal: Number(d.subtotal || 0),
    total: Number(d.total || 0),
    no_batch: '',
    kadaluarsa: d.expire && d.expire !== '0000-00-00'
      ? d.expire
      : dateToISO(new Date(new Date().setFullYear(new Date().getFullYear() + 2))),
    update_harga: false,
    is_new_item: false,
  }))

  recalculate()
  showSpModal.value = false
  Swal.fire({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 1800,
    icon: 'success',
    title: `Data SP ${sp.no_pemesanan} dimuat`
  })
}

// ==================== BARANG & MAPPING ====================
const showModal = ref(false)
const mappingItemIndex = ref(null)
const searchQuery = ref('')
const searchResults = ref([])
const loadingSearch = ref(false)

const openBarangModal = () => {
  mappingItemIndex.value = null
  showModal.value = true
}

const openMappingModal = (index) => {
  mappingItemIndex.value = index
  const itemToMap = items.value[index]
  searchQuery.value = itemToMap.nama_brng || ''
  showModal.value = true
  if (searchQuery.value) searchBarang()
}

const openTambahMaster = (index) => {
  Swal.fire('Info', 'Silahkan tambahkan obat baru lewat menu Master Barang Farmasi terlebih dahulu, lalu pilih manual.', 'info')
}

const closeBarangModal = () => {
  showModal.value = false
  searchQuery.value = ''
  searchResults.value = []
}

// ==================== SMART FAKTUR SCANNER ====================
const showScanModal = ref(false)
const scanFile = ref(null)
const scanPreview = ref(null)
const isPdf = ref(false)
const isScanning = ref(false)
const fakturFileInput = ref(null)

const openScanModal = () => { showScanModal.value = true }
const closeScanModal = () => {
  if (isScanning.value) return
  showScanModal.value = false
  removeScanFile()
}
const triggerFileInput = () => {
  if (fakturFileInput.value) fakturFileInput.value.click()
}
const handleFakturFileSelect = (e) => {
  const file = e.target.files[0]
  if (!file) return
  if (file.size > 5 * 1024 * 1024) {
    Swal.fire('Error', 'Ukuran file maksimal 5MB!', 'error')
    return
  }
  scanFile.value = file
  isPdf.value = file.type === 'application/pdf'
  if (!isPdf.value) {
    const reader = new FileReader()
    reader.onload = (evt) => { scanPreview.value = evt.target.result }
    reader.readAsDataURL(file)
  } else {
    scanPreview.value = 'pdf-placeholder'
  }
}
const removeScanFile = () => {
  scanFile.value = null
  scanPreview.value = null
  isPdf.value = false
  if (fakturFileInput.value) fakturFileInput.value.value = ''
}
const processScan = async () => {
  if (!scanFile.value) return
  isScanning.value = true
  const formData = new FormData()
  formData.append('image', scanFile.value)
  try {
    const { data } = await api.post('/farmasi/penerimaan-obat/scan-faktur', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    if (data && data.success) {
      let addedCount = 0
      if (data.data.items && Array.isArray(data.data.items)) {
        for (const scanItem of data.data.items) {
          items.value.push({
            kode_brng: scanItem.kode_brng || '',
            nama_brng: scanItem.nama_brng || 'Item Tidak Diketahui',
            kode_sat: scanItem.kode_sat || 'Pcs',
            kode_sat_kecil: scanItem.kode_sat || 'Pcs',
            kode_satbesar: scanItem.kode_sat || 'Pcs',
            isi: 1,
            nama_satuan: scanItem.nama_satuan || scanItem.kode_sat || 'Pcs',
            jumlah: scanItem.jumlah || 1,
            jumlah2: scanItem.jumlah || 1,
            h_pesan: scanItem.h_pesan || 0,
            dis: 0,
            besardis: 0,
            subtotal: 0,
            total: 0,
            no_batch: scanItem.no_batch || '',
            kadaluarsa: scanItem.kadaluarsa || dateToISO(new Date(new Date().setFullYear(new Date().getFullYear() + 2))),
            update_harga: false,
            is_new_item: scanItem.is_new_item
          })
          addedCount++
        }
      }
      recalculate()
      Swal.fire({ title: 'Scan Berhasil', text: `${addedCount} item obat telah ditambahkan ke tabel.`, icon: 'success' })
      if (data.data.tanggal_faktur) form.tgl_faktur = data.data.tanggal_faktur
      showScanModal.value = false
      removeScanFile()
    } else {
      Swal.fire('Info AI', data.message || 'Respons tidak valid', 'info')
    }
  } catch (err) {
    Swal.fire('Error AI', err.response?.data?.message || 'Gagal memproses gambar faktur', 'error')
  } finally {
    isScanning.value = false
  }
}

const searchBarang = async () => {
  if (!searchQuery.value) return
  loadingSearch.value = true
  try {
    const { data } = await api.get('/farmasi/databarang', { params: { q: searchQuery.value, per_page: 20 } })
    searchResults.value = data.data.data
  } catch (err) {
    Swal.fire('Error', 'Gagal mencari data barang', 'error')
  } finally {
    loadingSearch.value = false
  }
}

const selectBarang = (brg) => {
  const exists = items.value.find(item => item.kode_brng === brg.kode_brng)
  if (exists) {
    Swal.fire('Info', 'Barang ini sudah ada di dalam tabel.', 'info')
    return
  }

  const newItem = {
    kode_brng: brg.kode_brng,
    nama_brng: brg.nama_brng,
    kode_sat: brg.kode_sat,
    kode_sat_kecil: brg.kode_sat,
    kode_satbesar: brg.kode_satbesar || brg.kode_sat,
    isi: Number(brg.isi || 1),
    nama_satuan: brg.satuan?.satuan || brg.kode_sat,
    jumlah: 1,
    jumlah2: 1,
    h_pesan: Number(brg.h_beli || brg.dasar || 0),
    dis: 0,
    besardis: 0,
    subtotal: 0,
    total: 0,
    no_batch: '',
    kadaluarsa: brg.expire && brg.expire !== '0000-00-00'
      ? brg.expire
      : dateToISO(new Date(new Date().setFullYear(new Date().getFullYear() + 2))),
    update_harga: false,
    is_new_item: false
  }

  if (mappingItemIndex.value !== null) {
    const aiItem = items.value[mappingItemIndex.value]
    newItem.jumlah = aiItem.jumlah || 1
    newItem.h_pesan = aiItem.h_pesan || newItem.h_pesan
    items.value.splice(mappingItemIndex.value, 1, newItem)
    closeBarangModal()
  } else {
    items.value.push(newItem)
  }
  recalculate()
}

const removeItem = (idx) => {
  items.value.splice(idx, 1)
  recalculate()
}

const recalculate = () => {
  let subtotalRaw = 0
  let discountSum = 0

  items.value.forEach(item => {
    if (!item.jumlah || item.jumlah < 1) item.jumlah = 1
    if (!item.h_pesan) item.h_pesan = 0
    if (!item.dis) item.dis = 0

    // Konversi jumlah2 (satuan kecil)
    if (item.kode_satbesar && item.kode_sat === item.kode_satbesar && item.kode_sat !== item.kode_sat_kecil) {
      item.jumlah2 = item.jumlah * Number(item.isi || 1)
    } else {
      item.jumlah2 = item.jumlah
    }

    const itemSub = item.jumlah * item.h_pesan
    const itemDisk = itemSub * (item.dis / 100)
    item.subtotal = itemSub
    item.besardis = itemDisk
    item.total = itemSub - itemDisk

    subtotalRaw += itemSub
    discountSum += itemDisk
  })

  form.total1 = subtotalRaw
  form.potongan = discountSum
  form.total2 = subtotalRaw - discountSum
  form.ppn = (ppnPercent.value / 100) * form.total2
  form.tagihan = form.total2 + form.ppn + Number(form.meterai || 0)
}

const editingNoFaktur = ref(null)

const resetFormInput = async () => {
  editingNoFaktur.value = null
  items.value = []
  form.no_order = ''
  form.kode_suplier = ''
  form.meterai = 0
  form.status = 'Belum Dibayar'
  recalculate()
  await fetchAutoNomor()
}

const cancelEditFaktur = async () => {
  await resetFormInput()
  activeTab.value = 'riwayat'
}

const startEditFaktur = async (row) => {
  if (row.status === 'Sudah Dibayar') {
    Swal.fire('Tidak Diizinkan', 'Faktur yang sudah dibayar tidak dapat diedit.', 'warning')
    return
  }
  try {
    const { data } = await api.get('/farmasi/penerimaan-obat/detail', {
      params: { no_faktur: row.no_faktur }
    })
    if (!data?.success || !data.data) {
      Swal.fire('Error', 'Gagal memuat detail faktur untuk diedit.', 'error')
      return
    }
    const f = data.data
    editingNoFaktur.value = f.no_faktur
    form.no_faktur = f.no_faktur
    form.no_order = f.no_order || '-'
    form.kode_suplier = f.kode_suplier || ''
    form.kd_bangsal = f.kd_bangsal || ''
    form.nip = f.nip || ''
    form.tgl_pesan = f.tgl_pesan || dateToISO(new Date())
    form.tgl_faktur = f.tgl_faktur || dateToISO(new Date())
    form.tgl_tempo = f.tgl_tempo || dateToISO(new Date())
    form.status = f.status || 'Belum Dibayar'
    form.meterai = Number(f.meterai || 0)
    ppnPercent.value = Number(f.total2 || 0) > 0 && Number(f.ppn || 0) > 0
      ? Math.round((Number(f.ppn) / Number(f.total2)) * 10000) / 100
      : 0

    items.value = (f.detail_pesan || []).map(d => {
      const brg = d.barang || {}
      const jml = Number(d.jumlah || 1)
      const jml2 = Number(d.jumlah2 || jml)
      const isi = Number(brg.isi || (jml > 0 ? jml2 / jml : 1))
      return {
        kode_brng: d.kode_brng,
        nama_brng: brg.nama_brng || d.kode_brng,
        kode_sat: d.kode_sat || brg.kode_sat || 'Pcs',
        kode_sat_kecil: brg.kode_sat || d.kode_sat || 'Pcs',
        kode_satbesar: brg.kode_satbesar || d.kode_sat || 'Pcs',
        isi: isi > 0 ? isi : 1,
        nama_satuan: d.kode_sat || brg.kode_sat || 'Pcs',
        jumlah: jml,
        jumlah2: jml2,
        h_pesan: Number(d.h_pesan || 0),
        dis: Number(d.dis || 0),
        besardis: Number(d.besardis || 0),
        subtotal: Number(d.subtotal || 0),
        total: Number(d.total || 0),
        no_batch: d.no_batch || '',
        kadaluarsa: d.kadaluarsa && d.kadaluarsa !== '0000-00-00' ? d.kadaluarsa : '',
        update_harga: false,
        is_new_item: false,
      }
    })

    recalculate()
    activeTab.value = 'input'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    Swal.fire('Error', err.response?.data?.message || 'Gagal membuka mode edit faktur.', 'error')
  }
}

const submitUpdateFaktur = async (forceBackdate = false) => {
  loading.value = true
  try {
    const payload = { ...form, details: items.value, force_backdate: forceBackdate }
    const { data } = await api.put('/farmasi/penerimaan-obat/update', payload)
    await Swal.fire('Berhasil Diperbarui', data.message || 'Faktur berhasil diperbarui.', 'success')
    await resetFormInput()
    activeTab.value = 'riwayat'
    fetchHistory(historyPagination.value.current_page)
  } catch (err) {
    const resData = err.response?.data
    if (resData?.requires_backdate_confirm) {
      loading.value = false
      const confirm = await Swal.fire({
        title: 'Peringatan Tanggal Backdate (SO)',
        html: `<div class="text-start small">${resData.message}</div>`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d97706',
        confirmButtonText: 'Ya, Tetap Simpan Perubahan',
        cancelButtonText: 'Batal & Periksa Tanggal',
      })
      if (confirm.isConfirmed) {
        await submitUpdateFaktur(true)
      }
      return
    }
    Swal.fire('Error', resData?.message || 'Gagal memperbarui faktur!', 'error')
  } finally {
    loading.value = false
  }
}

const simpanTransaksi = async () => {
  if (!form.no_faktur || !form.no_order || !form.kd_bangsal || !form.kode_suplier || !form.nip) {
    Swal.fire('Validasi Error', 'No. Faktur, No. Order, Supplier, Gudang Tujuan, dan Petugas wajib diisi!', 'warning')
    return
  }
  if (items.value.length === 0) {
    Swal.fire('Validasi Error', 'Silahkan tambahkan minimal 1 item obat.', 'warning')
    return
  }
  if (items.value.some(i => !i.kode_brng)) {
    Swal.fire('Validasi Error', 'Masih ada item yang belum dipetakan ke kode barang SIMRS.', 'warning')
    return
  }

  if (editingNoFaktur.value) {
    await submitUpdateFaktur(false)
    return
  }

  loading.value = true
  try {
    const payload = { ...form, details: items.value }
    const { data } = await api.post('/farmasi/penerimaan-obat', payload)
    Swal.fire('Berhasil Disimpan', data.message || 'Penerimaan obat berhasil disimpan, stok & jurnal diperbarui.', 'success')
    items.value = []
    form.no_order = ''
    form.meterai = 0
    recalculate()
    await fetchAutoNomor()
  } catch (err) {
    Swal.fire('Error', err.response?.data?.message || 'Gagal menyimpan faktur!', 'error')
  } finally {
    loading.value = false
  }
}

// ==================== TAB 2: RIWAYAT / CARI PEMESANAN ====================
const loadingHistory = ref(false)
const historyList = ref([])
const historySummary = ref({ total_faktur: 0, total_tagihan: 0, belum_dibayar: 0 })
const historyPagination = ref({ current_page: 1, last_page: 1, total: 0 })
const historyFilters = reactive({
  tgl_awal: dateToISO(new Date(new Date().setDate(new Date().getDate() - 30))),
  tgl_akhir: dateToISO(new Date()),
  kd_bangsal: '',
  status: '',
  q: '',
})
const showDetailModal = ref(false)
const selectedFaktur = ref(null)
const editingBatchEd = ref(false)
const savingBatchEd = ref(false)
const batchEdForm = ref([])

const closeDetailModal = () => {
  showDetailModal.value = false
  editingBatchEd.value = false
  batchEdForm.value = []
}

const toggleAllSyncEd = (checked) => {
  batchEdForm.value.forEach(item => {
    item.update_master_expire = checked
  })
}

const startEditBatchEd = () => {
  editingBatchEd.value = true
  batchEdForm.value = (selectedFaktur.value?.detail_pesan || []).map(d => ({
    kode_brng: d.kode_brng,
    nama_brng: d.barang?.nama_brng || d.kode_brng,
    kode_sat: d.kode_sat,
    jumlah: d.jumlah,
    jumlah2: d.jumlah2,
    h_pesan: d.h_pesan,
    dis: d.dis,
    total: d.total,
    old_no_batch: d.no_batch || '',
    no_batch: d.no_batch || '',
    kadaluarsa: d.kadaluarsa && d.kadaluarsa !== '0000-00-00' ? d.kadaluarsa : dateToISO(new Date()),
    update_master_expire: false,
  }))
}

const saveBatchEd = async () => {
  if (!selectedFaktur.value) return
  savingBatchEd.value = true
  try {
    const { data } = await api.patch('/farmasi/penerimaan-obat/batch-ed', {
      no_faktur: selectedFaktur.value.no_faktur,
      items: batchEdForm.value.map(i => ({
        kode_brng: i.kode_brng,
        old_no_batch: i.old_no_batch,
        no_batch: i.no_batch,
        kadaluarsa: i.kadaluarsa,
        update_master_expire: i.update_master_expire,
      }))
    })
    if (data.success) {
      selectedFaktur.value = data.data
      editingBatchEd.value = false
      Swal.fire({ icon: 'success', title: 'Berhasil', text: data.message, timer: 1600, showConfirmButton: false })
    }
  } catch (err) {
    Swal.fire('Error', err.response?.data?.message || 'Gagal memperbarui Batch & ED', 'error')
  } finally {
    savingBatchEd.value = false
  }
}

const switchToRiwayat = () => {
  activeTab.value = 'riwayat'
  fetchHistory(1)
}

const fetchHistory = async (page = 1) => {
  loadingHistory.value = true
  try {
    const { data } = await api.get('/farmasi/penerimaan-obat', {
      params: { ...historyFilters, page, limit: 15 }
    })
    if (data.success) {
      const pag = data.data
      historyList.value = pag.data || []
      historyPagination.value = {
        current_page: pag.current_page || 1,
        last_page: pag.last_page || 1,
        total: pag.total || 0,
      }
      historySummary.value = data.summary || { total_faktur: 0, total_tagihan: 0, belum_dibayar: 0 }
    }
  } catch (err) {
    Swal.fire('Error', 'Gagal memuat riwayat faktur', 'error')
  } finally {
    loadingHistory.value = false
  }
}

const statusBadgeClass = (status) => {
  if (status === 'Sudah Dibayar') return 'bg-success'
  if (status === 'Titip Faktur') return 'bg-info text-dark'
  if (status === 'Belum Lunas') return 'bg-warning text-dark'
  return 'bg-danger'
}

const viewFakturDetail = async (noFaktur) => {
  try {
    const { data } = await api.get('/farmasi/penerimaan-obat/detail', {
      params: { no_faktur: noFaktur }
    })
    if (data.success) {
      selectedFaktur.value = data.data
      showDetailModal.value = true
    }
  } catch (err) {
    Swal.fire('Error', 'Gagal memuat detail faktur', 'error')
  }
}

const changeFakturStatus = async (row, newStatus) => {
  try {
    const { data } = await api.patch(`/farmasi/penerimaan-obat/${encodeURIComponent(row.no_faktur)}/status`, {
      status: newStatus
    })
    if (data.success) {
      row.status = newStatus
      Swal.fire({ toast: true, position: 'top-end', showConfirmButton: false, timer: 1500, icon: 'success', title: 'Status diperbarui' })
      fetchHistory(historyPagination.value.current_page)
    }
  } catch (err) {
    Swal.fire('Error', err.response?.data?.message || 'Gagal mengubah status', 'error')
  }
}

const hapusFaktur = async (row) => {
  const confirm = await Swal.fire({
    title: `Hapus Faktur ${row.no_faktur}?`,
    text: 'Stok gudang akan dikurangi kembali, data batch dihapus, dan jurnal pemesanan akan dibalik.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#dc3545',
    confirmButtonText: 'Ya, Hapus Faktur',
    cancelButtonText: 'Batal'
  })
  if (!confirm.isConfirmed) return

  try {
    const { data } = await api.delete('/farmasi/penerimaan-obat/delete', {
      params: { no_faktur: row.no_faktur }
    })
    if (data.success) {
      Swal.fire('Terhapus', data.message, 'success')
      fetchHistory(historyPagination.value.current_page)
    }
  } catch (err) {
    Swal.fire('Gagal', err.response?.data?.message || 'Gagal menghapus faktur', 'error')
  }
}
</script>

<style scoped>
.penerimaan-obat-page {
  font-size: 0.85rem;
}
.modern-tab-switcher {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}
.modern-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: #64748b;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s ease;
}
.modern-tab-btn:hover:not(.active) {
  color: #1e293b;
  background: rgba(255, 255, 255, 0.55);
}
.modern-tab-btn.active {
  background: #ffffff;
  color: #0284c7;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1), 0 1px 2px rgba(15, 23, 42, 0.06);
}
.crisp-checkbox {
  border: 1.5px solid #94a3b8 !important;
  cursor: pointer;
}
.crisp-checkbox:checked {
  border-color: #0d6efd !important;
}
.header-icon-badge {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: #e0f2fe;
  color: #0284c7;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
}
.compact-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
}
:deep(.vs__dropdown-menu) {
  z-index: 9999 !important;
  font-size: 0.8125rem;
}
:deep(.vs__dropdown-toggle) {
  min-height: 31px !important;
  border-radius: 0.25rem;
  border-color: #dee2e6;
  padding: 0 4px !important;
  font-size: 0.8125rem;
}
:deep(.vs__selected-options) {
  padding: 0 2px !important;
}
:deep(.vs__selected) {
  margin: 2px 2px 0 !important;
  font-size: 0.8125rem;
}
:deep(.vs__search) {
  margin-top: 2px !important;
  font-size: 0.8125rem;
}
:deep(.vs__actions) {
  padding: 2px 6px 0 3px !important;
}
.cursor-pointer {
  cursor: pointer;
  transition: opacity 0.2s;
}
.cursor-pointer:hover {
  opacity: 0.8;
}
.animate-pulse {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: .5; }
}
</style>
