import api from './api'

export const satuSehatService = {
  getEncounter(params) {
    return api.get('/satusehat/encounter', { params })
  },
  getPatientSummary(params) {
    return api.get('/satusehat/patient/summary', { params })
  },
  getMappedPatients(params) {
    return api.get('/satusehat/patient/mapped', { params })
  },
  getNewbornPatients(params) {
    return api.get('/satusehat/patient/babies', { params })
  },
  searchBabyByMotherNik(data) {
    return api.post('/satusehat/patient/baby/search', data)
  },
  registerBabyPatient(data) {
    return api.post('/satusehat/patient/baby/register', data)
  },
  batchSyncBabies(data) {
    return api.post('/satusehat/patient/baby/batch-sync', data, { timeout: 180000 })
  },
  batchSyncNonBabies(data) {
    return api.post('/satusehat/patient/nik/batch-sync', data, { timeout: 180000 })
  },
  quickGenerateIhs(data) {
    return api.post('/satusehat/patient/quick-generate', data, { timeout: 60000 })
  },
  deletePatientMapping(noRkmMedis) {
    return api.delete(`/satusehat/patient/mapped/${encodeURIComponent(noRkmMedis)}`)
  },
  getUnsyncedPatients(params) {
    return api.get('/satusehat/patient/unsynced', { params })
  },
  registerPatient(data) {
    return api.post('/satusehat/patient/register', data)
  },
  syncEncounter(data) {
    return api.post('/satusehat/encounter/sync', data)
  },

  // Observation
  getObservations(params) {
    return api.get('/satusehat/observation', { params })
  },
  syncObservation(data) {
    return api.post('/satusehat/observation/sync', data)
  },

  // Condition (Diagnosis)
  getConditions(params) {
    return api.get('/satusehat/condition', { params })
  },
  syncCondition(data) {
    return api.post('/satusehat/condition/sync', data)
  },

  // Procedure
  getProcedures(params) {
    return api.get('/satusehat/procedure', { params })
  },
  syncProcedure(data) {
    return api.post('/satusehat/procedure/sync', data)
  },

  // Service Requests
  getServiceRequestRadiologi(params) {
    return api.get('/satusehat/servicerequest-radiology', { params })
  },
  syncServiceRequestRadiologi(data) {
    return api.post('/satusehat/servicerequest-radiology/sync', data)
  },
  pushOrthancRadiologi(data) {
    return api.post('/satusehat/servicerequest-radiology/push-orthanc', data)
  },
  updatePacsAccessionRadiologi(data) {
    return api.post('/satusehat/servicerequest-radiology/update-pacs-accession', data)
  },

  // Medication Request
  getMedicationRequests(params) {
    return api.get('/satusehat/medication-request', { params })
  },
  syncMedicationRequest(data) {
    return api.post('/satusehat/medication-request/sync', data)
  },

  // Medication Dispense
  getMedicationDispenses(params) {
    return api.get('/satusehat/medication-dispense', { params })
  },
  syncMedicationDispense(data) {
    return api.post('/satusehat/medication-dispense/sync', data)
  },

  // Medication Statement
  getMedicationStatements(params) {
    return api.get('/satusehat/medication-statement', { params })
  },
  syncMedicationStatement(data) {
    return api.post('/satusehat/medication-statement/sync', data)
  },

  // Question Response Telaah Farmasi
  getQuestionResponseTelaahFarmasi(params) {
    return api.get('/satusehat/questionresponse-telaah-farmasi', { params })
  },
  syncQuestionResponseTelaahFarmasi(data) {
    return api.post('/satusehat/questionresponse-telaah-farmasi/sync', data)
  },

  // CarePlan
  getCarePlans(params) {
    return api.get('/satusehat/careplan', { params })
  },
  syncCarePlan(data) {
    return api.post('/satusehat/careplan/sync', data)
  },

  // Diet Pasien (Composition)
  getDiets(params) {
    return api.get('/satusehat/diet', { params })
  },
  syncDiet(data) {
    return api.post('/satusehat/diet/sync', data)
  },
  sendSingleDiet(data) {
    return api.post('/satusehat/diet/send', data)
  },

  // Composition Resume Medis (IGD 97663-9, Ralan 88645-7, Ranap 34105-7)
  getCompositionResume(params) {
    return api.get('/satusehat/composition-resume', { params })
  },
  previewCompositionResume(noRawat) {
    return api.get('/satusehat/composition-resume/preview', { params: { no_rawat: noRawat } })
  },
  sendCompositionResume(data) {
    return api.post('/satusehat/composition-resume/send', data, { timeout: 60000 })
  },
  syncBatchCompositionResume(data) {
    return api.post('/satusehat/composition-resume/sync', data, { timeout: 180000 })
  },
  getMappingKeluhan(params) {
    return api.get('/satusehat/mapping-keluhan', { params })
  },
  saveMappingKeluhan(data) {
    return api.post('/satusehat/mapping-keluhan', data)
  },
  deleteMappingKeluhan(id) {
    return api.delete(`/satusehat/mapping-keluhan/${id}`)
  },
  testMappingKeluhan(text) {
    return api.post('/satusehat/mapping-keluhan/test', { text })
  },

  // Anamnesis & Asesmen (Condition & Observation standalone)
  getAnamnesisAsesmen(params) {
    return api.get('/satusehat/anamnesis-asesmen', { params })
  },
  previewAnamnesisAsesmen(noRawat) {
    return api.get('/satusehat/anamnesis-asesmen/preview', { params: { no_rawat: noRawat } })
  },
  sendAnamnesisAsesmen(data) {
    return api.post('/satusehat/anamnesis-asesmen/send', data, { timeout: 60000 })
  },
  syncBatchAnamnesisAsesmen(data) {
    return api.post('/satusehat/anamnesis-asesmen/sync', data, { timeout: 180000 })
  },

  // Master Mapping KPTL v2.0 ↔ Tindakan & Kamar RSIA
  getKptlSummary() {
    return api.get('/satusehat/mapping-kptl/summary')
  },
  getKptlMappings(params) {
    return api.get('/satusehat/mapping-kptl', { params })
  },
  searchKptlRef(params) {
    return api.get('/satusehat/mapping-kptl/ref', { params })
  },
  suggestKptl(nama, sumber = 'jns_perawatan') {
    return api.get('/satusehat/mapping-kptl/suggest', { params: { nama, sumber } })
  },
  saveKptlMapping(data) {
    return api.post('/satusehat/mapping-kptl', data)
  },
  verifyKptlMapping(data) {
    return api.post('/satusehat/mapping-kptl/verify', data)
  },
  autoSuggestKptlBatch(data) {
    return api.post('/satusehat/mapping-kptl/auto-suggest', data, { timeout: 120000 })
  },
  deleteKptlMapping(id) {
    return api.delete(`/satusehat/mapping-kptl/${id}`)
  },

  // Billing Klaim (Account + PATCH Encounter + ChargeItem + Invoice)
  getBillingKlaim(params) {
    return api.get('/satusehat/billing-klaim', { params })
  },
  previewBillingKlaim(noRawat) {
    return api.get('/satusehat/billing-klaim/preview', { params: { no_rawat: noRawat } })
  },
  sendBillingKlaim(data) {
    return api.post('/satusehat/billing-klaim/send', data, { timeout: 120000 })
  },
  syncBatchBillingKlaim(data) {
    return api.post('/satusehat/billing-klaim/sync', data, { timeout: 300000 })
  },

  // Console Klaim All-in-One (Preview Klaim & RME)
  getConsoleKlaimList(params) {
    return api.get('/satusehat/console-klaim', { params })
  },
  getConsoleKlaimDetail(noRawat) {
    return api.get('/satusehat/console-klaim/detail', { params: { no_rawat: noRawat } })
  },
  syncConsoleKlaimMissing(data) {
    return api.post('/satusehat/console-klaim/sync-missing', data, { timeout: 180000 })
  },

  // Specimen Radiology
  getSpecimenRadiology(params) {
    return api.get('/satusehat/specimen-radiology', { params })
  },
  syncSpecimenRadiology(data) {
    return api.post('/satusehat/specimen-radiology/sync', data)
  },

  // Observation Radiology
  getObservationRadiology(params) {
    return api.get('/satusehat/observation-radiology', { params })
  },
  syncObservationRadiology(data) {
    return api.post('/satusehat/observation-radiology/sync', data)
  },

  // DiagnosticReport Radiology
  getDiagnosticReportRadiology(params) {
    return api.get('/satusehat/diagnosticreport-radiology', { params })
  },
  syncDiagnosticReportRadiology(data) {
    return api.post('/satusehat/diagnosticreport-radiology/sync', data)
  },

  // Dashboard
  getDashboard(params = {}) {
    return api.get('/satusehat/dashboard', { params })
  },

  // KFA Mapping
  getKfaObatLokal(params) {
    return api.get('/satusehat/kfa/obat-lokal', { params })
  },
  searchKfa(params) {
    return api.get('/satusehat/kfa/search', { params })
  },
  saveKfaMapping(data) {
    return api.post('/satusehat/kfa/mapping', data)
  },
  deleteKfaMapping(kodeBrng) {
    return api.delete(`/satusehat/kfa/mapping/${kodeBrng}`)
  },
  syncKfaMedication(data) {
    return api.post('/satusehat/kfa/medication/sync', data)
  },

  // Location Mapping
  getDepartmentsMapped() {
    return api.get('/satusehat/location/departments')
  },
  getLocationRalan() {
    return api.get('/satusehat/location/ralan')
  },
  getLocationRanap() {
    return api.get('/satusehat/location/ranap')
  },
  getLocationGeneric() {
    return api.get('/satusehat/location/generic')
  },
  getLocationFarmasi() {
    return api.get('/satusehat/location/farmasi')
  },
  saveLocationMapping(data) {
    return api.post('/satusehat/location/mapping', data)
  },
  deleteLocationMapping(params) {
    return api.delete('/satusehat/location/mapping', { params })
  },

  // Episode of Care
  getEpisodeOfCare(params) {
    return api.get('/satusehat/episodeofcare', { params })
  },
  syncEpisodeOfCare(data) {
    return api.post('/satusehat/episodeofcare/sync', data)
  },

  // Mapping Radiologi
  getMappingRadiologi(params) {
    return api.get('/satusehat/mapping-radiologi', { params })
  },
  showMappingRadiologi(id) {
    return api.get(`/satusehat/mapping-radiologi/${id}`)
  },
  saveMappingRadiologi(data) {
    return api.post('/satusehat/mapping-radiologi', data)
  },
  deleteMappingRadiologi(id) {
    return api.delete(`/satusehat/mapping-radiologi/${id}`)
  },
  searchAiRadiologi(data) {
    return api.post('/satusehat/mapping-radiologi/ai-search', data)
  },

  // Mapping Lab
  getMappingLab(params) {
    return api.get('/satusehat/mapping-lab', { params })
  },
  saveMappingLab(data) {
    return api.post('/satusehat/mapping-lab', data)
  },
  deleteMappingLab(id) {
    return api.delete(`/satusehat/mapping-lab/${id}`)
  },
  searchAiLab(data) {
    return api.post('/satusehat/mapping-lab/ai-search', data)
  },

  // ServiceRequest Lab
  getServiceRequestLab(params) {
    return api.get('/satusehat/servicerequest-lab', { params })
  },
  sendServiceRequestLab(data) {
    return api.post('/satusehat/servicerequest-lab/send', data)
  },
  syncServiceRequestLab(data) {
    return api.post('/satusehat/servicerequest-lab/sync', data)
  },

  // Specimen Lab
  getSpecimenLab(params) {
    return api.get('/satusehat/specimen-lab', { params })
  },
  sendSpecimenLab(data) {
    return api.post('/satusehat/specimen-lab/send', data)
  },
  syncSpecimenLab(data) {
    return api.post('/satusehat/specimen-lab/sync', data)
  },

  // Observation Lab PK
  getObservationLab(params) {
    return api.get('/satusehat/observation-lab', { params })
  },
  sendObservationLab(data) {
    return api.post('/satusehat/observation-lab/send', data)
  },
  syncObservationLab(data) {
    return api.post('/satusehat/observation-lab/sync', data)
  },

  // DiagnosticReport Lab PK
  getDiagnosticReportLab(params) {
    return api.get('/satusehat/diagnosticreport-lab', { params })
  },
  sendDiagnosticReportLab(data) {
    return api.post('/satusehat/diagnosticreport-lab/send', data)
  },
  syncDiagnosticReportLab(data) {
    return api.post('/satusehat/diagnosticreport-lab/sync', data)
  },

  // Alergi Pasien (AllergyIntolerance)
  getAllergies(params) {
    return api.get('/satusehat/allergy', { params })
  },
  sendSingleAllergy(data) {
    return api.post('/satusehat/allergy/send', data)
  },
  syncAllergy(data) {
    return api.post('/satusehat/allergy/sync', data)
  },
  getAllergyMappings(params) {
    return api.get('/satusehat/allergy/mapping', { params })
  },
  saveAllergyMapping(data) {
    return api.post('/satusehat/allergy/mapping', data)
  },
  deleteAllergyMapping(id) {
    return api.delete('/satusehat/allergy/mapping/' + id)
  },

  // Imunisasi Pasien (Immunization)
  getImmunizations(params) {
    return api.get('/satusehat/immunization', { params })
  },
  sendSingleImmunization(data) {
    return api.post('/satusehat/immunization/send', data)
  },
  syncImmunization(data) {
    return api.post('/satusehat/immunization/sync', data)
  },
  getImmunizationMappings(params) {
    return api.get('/satusehat/immunization/mapping', { params })
  },
  saveImmunizationMapping(data) {
    return api.post('/satusehat/immunization/mapping', data)
  },
  deleteImmunizationMapping(kodeBrng) {
    return api.delete('/satusehat/immunization/mapping/' + kodeBrng)
  },
  getAvailableVaccineItems(params) {
    return api.get('/satusehat/immunization/available-items', { params })
  },

  // Nutrition Order Pasien (NutritionOrder)
  getNutritionOrders(params) {
    return api.get('/satusehat/nutrition-order', { params })
  },
  sendSingleNutritionOrder(data) {
    return api.post('/satusehat/nutrition-order/send', data)
  },
  syncNutritionOrder(data) {
    return api.post('/satusehat/nutrition-order/sync', data)
  },
  getNutritionMappings(params) {
    return api.get('/satusehat/nutrition-order/mapping', { params })
  },
  saveNutritionMapping(data) {
    return api.post('/satusehat/nutrition-order/mapping', data)
  },
  deleteNutritionMapping(id) {
    return api.delete('/satusehat/nutrition-order/mapping/' + id)
  }
}

export default satuSehatService

