import api from './api'

const laporanBillingTindakanService = {
  getMaster(params = {}) {
    return api.get('/keuangan/laporan-billing-tindakan/master', { params })
  },
  getSummary(params = {}) {
    return api.get('/keuangan/laporan-billing-tindakan', { params })
  },
  getDetail(params = {}) {
    return api.get('/keuangan/laporan-billing-tindakan/detail', { params })
  }
}

export default laporanBillingTindakanService
