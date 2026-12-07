import api from './api'

const auditStokService = {
  /**
   * Ambil daftar depo (beserta tgl SO terakhir & jumlah stok minus),
   * kategori, golongan, jenis, serta deteksi batch mode aktif/non-aktif.
   */
  getAttributes() {
    return api.get('/farmasi/audit-stok/attributes')
  },

  /**
   * Level 1: Ringkasan sirkulasi & audit stok per item (atau per batch)
   * lengkap dengan KPI cards, filter cepat, sorting, dan pagination.
   */
  getSummary(params) {
    return api.get('/farmasi/audit-stok', { params })
  },

  /**
   * Level 2: Lacak perjalanan stok 1 item x depo dari riwayat_barang_medis
   * + deteksi titik putus rantai (chain break) & detail per sumber transaksi.
   */
  getTrace(params) {
    return api.get('/farmasi/audit-stok/trace', { params })
  },

  /**
   * Export hasil audit (termasuk rincian semua sumber masuk/keluar) ke CSV.
   */
  exportCsv(params) {
    return api.get('/farmasi/audit-stok/export', {
      params,
      responseType: 'blob'
    })
  }
}

export default auditStokService
