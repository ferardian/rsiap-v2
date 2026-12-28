<template>
  <div class="console-klaim-page">
    <!-- Header -->
    <div class="header-card">
      <div class="header-left">
        <div class="header-icon">
          <i class="fas fa-desktop"></i>
        </div>
        <div>
          <h2 class="page-title">Preview Klaim &amp; RME (Console Klaim SATUSEHAT)</h2>
          <p class="page-subtitle">
            Simulasi terpadu ala Console Klaim Kemenkes — cek kesiapan <strong>Encounter</strong>, <strong>SOAP (S-O-A-P)</strong>,
            <strong>Resume Medis</strong>, dan <strong>Billing (Account, ChargeItem &amp; Invoice)</strong> dalam 1 halaman
          </p>
        </div>
      </div>
      <div class="header-actions" v-if="detail">
        <button class="btn btn-outline-secondary btn-sm" @click="backToList">
          <i class="fas fa-arrow-left me-1"></i> Daftar Kunjungan
        </button>
        <button class="btn btn-outline-primary btn-sm" @click="openDetail(detail.header.no_rawat)" :disabled="loadingDetail">
          <i class="fas fa-sync-alt" :class="{ 'fa-spin': loadingDetail }"></i> Muat Ulang
        </button>
        <button class="btn btn-success btn-sm" @click="syncMissing('all')" :disabled="syncingMode !== ''">
          <i class="fas" :class="syncingMode === 'all' ? 'fa-spinner fa-spin' : 'fa-bolt'"></i>
          {{ syncingMode === 'all' ? 'Menyinkronkan...' : 'Sync Semua yang Kurang' }}
        </button>
      </div>
    </div>

    <!-- MODE 1: DAFTAR PENCARIAN KUNJUNGAN -->
    <template v-if="!detail">
      <div class="filter-card">
        <div class="filter-grid">
          <div class="filter-item">
            <label>Tanggal Awal</label>
            <input type="date" v-model="filters.tglAwal" class="form-control form-control-sm" @change="resetAndFetch" />
          </div>
          <div class="filter-item">
            <label>Tanggal Akhir</label>
            <input type="date" v-model="filters.tglAkhir" class="form-control form-control-sm" @change="resetAndFetch" />
          </div>
          <div class="filter-item">
            <label>Jenis Layanan</label>
            <select v-model="filters.jenis_layanan" class="form-select form-select-sm" @change="resetAndFetch">
              <option value="">Semua Layanan</option>
              <option value="IGD">IGD</option>
              <option value="Ralan">Rawat Jalan</option>
              <option value="Ranap">Rawat Inap</option>
            </select>
          </div>
          <div class="filter-item filter-wide">
            <label>Cari Pasien / No. Rawat / No. RM / No. SEP / No. Nota</label>
            <div class="input-group input-group-sm">
              <input
                type="text"
                v-model="filters.keyword"
                class="form-control"
                placeholder="Contoh: 2026/12/28/000008, No. SEP, atau nama pasien..."
                @keyup.enter="resetAndFetch"
              />
              <button class="btn btn-primary" @click="resetAndFetch">
                <i class="fas fa-search me-1"></i> Cari
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th style="width: 175px;">No. Rawat &amp; Tgl</th>
                <th>Pasien, Poli &amp; SEP</th>
                <th>Checklist Kesiapan Klaim</th>
                <th style="width: 145px;" class="text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loadingList">
                <td colspan="4" class="text-center py-5 text-muted">
                  <i class="fas fa-spinner fa-spin me-2"></i> Memuat daftar kunjungan...
                </td>
              </tr>
              <tr v-else-if="rows.length === 0">
                <td colspan="4" class="text-center py-5 text-muted">
                  Tidak ada kunjungan ditemukan. Coba ubah rentang tanggal atau masukkan No. SEP / No. Rawat.
                </td>
              </tr>
              <tr v-for="row in rows" :key="row.no_rawat">
                <td>
                  <div class="fw-bold text-primary small">{{ row.no_rawat }}</div>
                  <div class="text-muted extra-small">{{ row.tgl_registrasi }} {{ row.jam_reg }}</div>
                  <span class="badge mt-1" :class="jenisBadgeClass(row.jenis_layanan)">{{ row.jenis_layanan }}</span>
                </td>
                <td>
                  <div class="fw-semibold">{{ row.nm_pasien }}</div>
                  <div class="text-muted extra-small">
                    RM: {{ row.no_rkm_medis }} &bull; {{ row.nm_poli }} &bull; {{ row.nm_dokter || '-' }}
                  </div>
                  <div class="d-flex flex-wrap gap-1 mt-1">
                    <span v-if="row.no_sep" class="badge bg-info-subtle text-info-emphasis border border-info-subtle extra-small">
                      SEP: {{ row.no_sep }}
                    </span>
                    <span v-if="row.no_nota" class="badge bg-light text-dark border extra-small">
                      Nota: {{ row.no_nota }}
                    </span>
                  </div>
                </td>
                <td>
                  <div class="res-badges">
                    <span class="res-pill" :class="row.id_encounter ? 'pill-ok' : 'pill-wait'">
                      <i class="fas" :class="row.id_encounter ? 'fa-check-circle' : 'fa-circle'"></i> Encounter
                    </span>
                    <span class="res-pill" :class="row.id_condition_keluhan ? 'pill-ok' : 'pill-wait'">
                      <i class="fas" :class="row.id_condition_keluhan ? 'fa-check-circle' : 'fa-circle'"></i> Keluhan
                    </span>
                    <span class="res-pill" :class="row.diag_count > 0 ? 'pill-ok' : 'pill-wait'">
                      <i class="fas" :class="row.diag_count > 0 ? 'fa-check-circle' : 'fa-circle'"></i> Diag ({{ row.diag_count }})
                    </span>
                    <span class="res-pill" :class="row.id_composition ? 'pill-ok' : 'pill-wait'">
                      <i class="fas" :class="row.id_composition ? 'fa-check-circle' : 'fa-circle'"></i> Resume
                    </span>
                    <span class="res-pill" :class="row.id_invoice ? 'pill-ok' : 'pill-wait'">
                      <i class="fas" :class="row.id_invoice ? 'fa-check-circle' : 'fa-circle'"></i> Invoice
                    </span>
                  </div>
                </td>
                <td class="text-end">
                  <button class="btn btn-primary btn-xs" @click="openDetail(row.no_rawat)">
                    <i class="fas fa-eye me-1"></i> Preview Klaim
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="pagination.last_page > 1" class="pagination-bar">
          <div class="text-muted small">
            Halaman {{ pagination.current_page }} dari {{ pagination.last_page }} (Total {{ pagination.total }} kunjungan)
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

    <!-- MODE 2: DETAIL PREVIEW ALA CONSOLE KLAIM KEMENKES -->
    <template v-else>
      <!-- Patient & Readiness Card -->
      <div class="patient-summary-card">
        <div class="ps-left">
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <span class="badge" :class="jenisBadgeClass(detail.header.jenis_layanan)">{{ detail.header.jenis_layanan }}</span>
            <h4 class="mb-0 fw-bold text-dark">{{ detail.header.nm_pasien }}</h4>
            <span class="badge bg-light text-dark border">RM: {{ detail.header.no_rkm_medis }}</span>
            <span v-if="detail.header.no_sep" class="badge bg-info-subtle text-info-emphasis border border-info-subtle">
              SEP: {{ detail.header.no_sep }}
            </span>
          </div>
          <div class="small text-muted mt-1 d-flex flex-wrap gap-3">
            <span><i class="fas fa-id-card me-1"></i>IHS Pasien: <code>{{ detail.header.id_pasien || 'Belum ada' }}</code></span>
            <span><i class="fas fa-hospital-user me-1"></i>Encounter: <code>{{ detail.header.id_encounter || 'Belum sync' }}</code></span>
            <span><i class="fas fa-user-md me-1"></i>{{ detail.header.nm_dokter || '-' }} ({{ detail.header.nm_poli }})</span>
            <span v-if="detail.header.no_nota"><i class="fas fa-receipt me-1"></i>Nota: <strong>{{ detail.header.no_nota }}</strong></span>
          </div>
        </div>
        <div class="ps-right">
          <div class="readiness-box">
            <div class="extra-small text-muted fw-bold text-uppercase">Kesiapan Klaim</div>
            <div class="readiness-score" :class="detail.readiness.score >= 83 ? 'text-success' : (detail.readiness.score >= 50 ? 'text-warning-emphasis' : 'text-danger')">
              {{ detail.readiness.score }}%
            </div>
            <div class="extra-small text-muted">{{ detail.readiness.passed }}/{{ detail.readiness.total }} pilar siap</div>
          </div>
        </div>
      </div>

      <!-- 3 Main Tabs -->
      <div class="detail-tabs">
        <button class="dtab-btn" :class="{ active: activeTab === 'soap' }" @click="activeTab = 'soap'">
          <i class="fas fa-stethoscope me-1"></i> SOAP Clinical Documentation
        </button>
        <button class="dtab-btn" :class="{ active: activeTab === 'composition' }" @click="activeTab = 'composition'">
          <i class="fas fa-file-medical-alt me-1"></i> Resume Medis (Composition)
          <span class="tab-badge" :class="detail.composition?.id_composition ? 'bg-success-subtle text-success' : 'bg-light text-muted'">
            {{ detail.composition?.id_composition ? 'Synced' : 'Pending' }}
          </span>
        </button>
        <button class="dtab-btn" :class="{ active: activeTab === 'billing' }" @click="activeTab = 'billing'">
          <i class="fas fa-file-invoice-dollar me-1"></i> Billing &amp; Rekonsiliasi
          <span class="tab-badge" :class="detail.billing?.context?.id_invoice ? 'bg-success-subtle text-success' : 'bg-light text-muted'">
            {{ detail.billing?.context?.id_invoice ? 'Invoice OK' : 'Pending' }}
          </span>
        </button>
      </div>

      <!-- TAB 1: SOAP CLINICAL DOCUMENTATION (ALA CONSOLE KLAIM KEMENKES) -->
      <div v-if="activeTab === 'soap'" class="soap-console-card">
        <div class="soap-header">
          <h4 class="soap-title mb-0">SOAP Clinical Documentation</h4>
          <button class="btn btn-outline-success btn-xs" @click="syncMissing('anamnesis')" :disabled="syncingMode !== ''">
            <i class="fas" :class="syncingMode === 'anamnesis' ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
            Sync S-O-A-P (Anamnesis &amp; Asesmen)
          </button>
        </div>

        <!-- S - SUBJECTIVE -->
        <div class="soap-section">
          <div class="soap-letter">S - Subjective</div>

          <!-- Chief Complaints -->
          <div class="soap-subblock">
            <div class="soap-subtitle">Chief Complaints ({{ detail.soap.subjective.keluhan_utama?.available ? 1 : 0 }})</div>
            <div v-if="detail.soap.subjective.keluhan_utama?.available" class="soap-item-row">
              <div class="soap-grid-4">
                <div>
                  <div class="meta-label">NARRATIVE</div>
                  <div class="small fw-semibold">{{ detail.soap.subjective.keluhan_utama.source_text }}</div>
                </div>
                <div>
                  <div class="meta-label">CODING</div>
                  <div class="small">
                    {{ detail.soap.subjective.keluhan_utama.display }}
                    <span class="code-badge">{{ detail.soap.subjective.keluhan_utama.code }}</span>
                    <span class="extra-small text-muted">SNOMED CT</span>
                  </div>
                </div>
                <div>
                  <div class="meta-label">STATUS SYNC</div>
                  <span v-if="detail.soap.subjective.keluhan_utama.synced_id" class="badge bg-success-subtle text-success border border-success-subtle extra-small">
                    Tersinkron
                  </span>
                  <span v-else class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle extra-small">
                    Siap Kirim (Belum Sync)
                  </span>
                </div>
                <div>
                  <div class="meta-label">RESOURCE ID</div>
                  <code class="extra-small">{{ detail.soap.subjective.keluhan_utama.synced_id || '-' }}</code>
                </div>
              </div>
            </div>
            <div v-else class="soap-empty">No data available</div>
          </div>

          <!-- History of Past Illness -->
          <div class="soap-subblock">
            <div class="soap-subtitle">History of Past Illness ({{ detail.soap.subjective.riwayat_penyakit?.available ? 1 : 0 }})</div>
            <div v-if="detail.soap.subjective.riwayat_penyakit?.available" class="soap-item-row">
              <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div class="small">{{ detail.soap.subjective.riwayat_penyakit.source_text }}</div>
                <span class="badge" :class="detail.soap.subjective.riwayat_penyakit.synced_id ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning-emphasis'">
                  {{ detail.soap.subjective.riwayat_penyakit.synced_id ? 'Synced' : 'Belum Sync' }}
                </span>
              </div>
            </div>
            <div v-else class="soap-empty">No data available</div>
          </div>

          <!-- Family History -->
          <div class="soap-subblock">
            <div class="soap-subtitle">Family History ({{ detail.soap.subjective.family_history?.available ? 1 : 0 }})</div>
            <div v-if="detail.soap.subjective.family_history?.available" class="soap-item-row">
              <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                  <div class="small fw-semibold">
                    {{ detail.soap.subjective.family_history.display }}
                    <span class="code-badge ms-1">{{ detail.soap.subjective.family_history.code }}</span>
                  </div>
                  <div class="extra-small text-muted">Catatan: {{ detail.soap.subjective.family_history.source_text }}</div>
                </div>
                <span class="badge" :class="detail.soap.subjective.family_history.synced_id ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning-emphasis'">
                  {{ detail.soap.subjective.family_history.synced_id ? 'Synced' : 'Belum Sync' }}
                </span>
              </div>
            </div>
            <div v-else class="soap-empty">No data available</div>
          </div>

          <!-- Allergies -->
          <div class="soap-subblock">
            <div class="soap-subtitle">Allergies ({{ detail.soap.subjective.allergies?.length || 0 }})</div>
            <div v-if="detail.soap.subjective.allergies?.length" class="soap-item-row">
              <div v-for="(al, i) in detail.soap.subjective.allergies" :key="i" class="small mb-1">
                <i class="fas fa-allergies text-danger me-1"></i>
                <strong>{{ al.alergi_text || 'Alergi Tercatat' }}</strong>
                <code class="extra-small text-muted ms-2">{{ al.id_allergy }}</code>
              </div>
            </div>
            <div v-else class="soap-empty">No data available</div>
          </div>
        </div>

        <!-- O - OBJECTIVE -->
        <div class="soap-section">
          <div class="soap-letter">O - Objective</div>

          <div class="soap-subblock">
            <div class="soap-subtitle">Vital Signs ({{ detail.soap.objective.vital_signs?.length || 0 }})</div>
            <div v-if="detail.soap.objective.vital_signs?.length" class="soap-list-rows">
              <div v-for="(vs, i) in detail.soap.objective.vital_signs" :key="i" class="soap-item-row">
                <div class="soap-grid-4">
                  <div>
                    <div class="meta-label">DESKRIPSI</div>
                    <div class="small fw-semibold">
                      {{ vs.label }} <span class="code-badge">{{ vs.loinc }}</span>
                    </div>
                  </div>
                  <div>
                    <div class="meta-label">NILAI</div>
                    <div class="small fw-bold">{{ vs.value }}</div>
                  </div>
                  <div>
                    <div class="meta-label">STATUS SYNC</div>
                    <span v-if="vs.id_observation" class="badge bg-success-subtle text-success extra-small">Synced</span>
                    <span v-else class="badge bg-light text-muted border extra-small">Belum Sync</span>
                  </div>
                  <div>
                    <div class="meta-label">OBSERVATION ID</div>
                    <code class="extra-small">{{ vs.id_observation || '-' }}</code>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="soap-empty">No data available</div>
          </div>

          <div class="soap-subblock">
            <div class="soap-subtitle">Asesmen, Skrining &amp; Fungsional</div>
            <div class="soap-item-row" v-if="detail.soap.objective.asesmen_igd?.available || detail.soap.objective.skrining?.available || detail.soap.objective.fungsional?.available">
              <div v-if="detail.soap.objective.asesmen_igd?.available" class="small mb-1">
                <span class="badge bg-danger-subtle text-danger me-1">Asesmen IGD 97667-0</span>
                {{ detail.soap.objective.asesmen_igd.source_text }}
              </div>
              <div v-if="detail.soap.objective.skrining?.available" class="small mb-1">
                <span class="badge bg-warning-subtle text-warning-emphasis me-1">Skrining TK000129</span>
                {{ detail.soap.objective.skrining.source_text }}
              </div>
              <div v-if="detail.soap.objective.fungsional?.available" class="small">
                <span class="badge bg-info-subtle text-info-emphasis me-1">Fungsional 47420-5</span>
                {{ detail.soap.objective.fungsional.source_text }}
              </div>
            </div>
            <div v-else class="soap-empty">No data available</div>
          </div>

          <div class="soap-subblock">
            <div class="soap-subtitle">Pemeriksaan Penunjang (Lab &amp; Radiologi)</div>
            <div class="d-flex flex-wrap gap-2 mt-1">
              <span class="badge bg-light text-dark border small">
                Lab: SR({{ detail.soap.objective.lab.servicerequest }}) &bull; Spec({{ detail.soap.objective.lab.specimen }}) &bull; Obs({{ detail.soap.objective.lab.observation }}) &bull; DR({{ detail.soap.objective.lab.diagnosticreport }})
              </span>
              <span class="badge bg-light text-dark border small">
                Radiologi: SR({{ detail.soap.objective.radiologi.servicerequest }}) &bull; Img({{ detail.soap.objective.radiologi.imagingstudy }}) &bull; Obs({{ detail.soap.objective.radiologi.observation }}) &bull; DR({{ detail.soap.objective.radiologi.diagnosticreport }})
              </span>
            </div>
          </div>
        </div>

        <!-- A - ASSESSMENT -->
        <div class="soap-section">
          <div class="soap-letter">A - Assessment</div>

          <div class="soap-subblock">
            <div class="soap-subtitle">Diagnosis ({{ detail.soap.assessment.diagnoses?.length || 0 }})</div>
            <div v-if="detail.soap.assessment.diagnoses?.length" class="soap-list-rows">
              <div v-for="(dx, i) in detail.soap.assessment.diagnoses" :key="i" class="soap-item-row">
                <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <div class="small fw-semibold">
                    <span class="code-badge me-1">{{ dx.kd_penyakit }}</span>
                    {{ dx.nm_penyakit || 'Diagnosa ICD-10' }}
                  </div>
                  <code class="extra-small text-success">{{ dx.id_condition }}</code>
                </div>
              </div>
            </div>
            <div v-else class="soap-empty">No data available</div>
          </div>

          <div class="soap-subblock">
            <div class="soap-subtitle">Rasional Klinis &amp; Prognosis (ClinicalImpression)</div>
            <div v-if="detail.soap.assessment.rasional_klinis?.available || detail.soap.assessment.prognosis?.available" class="soap-item-row">
              <div v-if="detail.soap.assessment.rasional_klinis?.available" class="small mb-1">
                <span class="badge bg-purple-subtle text-purple border me-1">TK000056</span>
                {{ detail.soap.assessment.rasional_klinis.source_text }}
              </div>
              <div v-if="detail.soap.assessment.prognosis?.available" class="small">
                <span class="badge bg-success-subtle text-success border me-1">Prognosis {{ detail.soap.assessment.prognosis.code }}</span>
                {{ detail.soap.assessment.prognosis.display }} &mdash; {{ detail.soap.assessment.prognosis.source_text }}
              </div>
            </div>
            <div v-else class="soap-empty">No data available</div>
          </div>
        </div>

        <!-- P - PLAN -->
        <div class="soap-section border-bottom-0 pb-0">
          <div class="soap-letter">P - Plan</div>

          <div class="soap-subblock">
            <div class="soap-subtitle">Prosedur / Tindakan ICD-9-CM ({{ detail.soap.plan.procedures?.length || 0 }})</div>
            <div v-if="detail.soap.plan.procedures?.length" class="soap-list-rows">
              <div v-for="(pr, i) in detail.soap.plan.procedures" :key="i" class="soap-item-row small">
                <span class="code-badge me-1">{{ pr.kode }}</span>
                {{ pr.deskripsi_panjang || 'Prosedur' }}
                <code class="extra-small text-success ms-2">{{ pr.id_procedure }}</code>
              </div>
            </div>
            <div v-else class="soap-empty">No data available</div>
          </div>

          <div class="soap-subblock">
            <div class="soap-subtitle">Farmasi, CarePlan &amp; Rencana Tindak Lanjut</div>
            <div class="d-flex flex-wrap gap-2 mt-1 mb-2">
              <span class="badge bg-light text-dark border small">MedicationRequest: {{ detail.soap.plan.medication_requests }}</span>
              <span class="badge bg-light text-dark border small">MedicationDispense: {{ detail.soap.plan.medication_dispenses }}</span>
              <span class="badge bg-light text-dark border small">CarePlan: {{ detail.soap.plan.care_plans?.length || 0 }}</span>
            </div>
            <div v-if="detail.soap.plan.rtl_kontrol?.available" class="soap-item-row small">
              <span class="badge bg-success-subtle text-success me-1">ServiceRequest {{ detail.soap.plan.rtl_kontrol.code }}</span>
              {{ detail.soap.plan.rtl_kontrol.source_text }}
            </div>
            <div v-if="detail.soap.plan.kondisi_pulang?.available" class="soap-item-row small mt-1">
              <span class="badge bg-primary-subtle text-primary me-1">Kondisi Pulang {{ detail.soap.plan.kondisi_pulang.code }}</span>
              {{ detail.soap.plan.kondisi_pulang.source_text }}
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: RESUME MEDIS (COMPOSITION) -->
      <div v-else-if="activeTab === 'composition'" class="soap-console-card">
        <div class="soap-header">
          <div>
            <h4 class="soap-title mb-0">Resume Medis (FHIR Composition)</h4>
            <div class="small text-muted mt-1">
              LOINC: <code>{{ detail.composition.loinc_code }}</code> &bull;
              Sections: <strong>{{ detail.composition.section_count || 0 }}</strong> &bull;
              Entries: <strong>{{ detail.composition.entry_count || 0 }}</strong> &bull;
              ID: <code>{{ detail.composition.id_composition || 'Belum terkirim' }}</code>
            </div>
          </div>
          <div class="d-flex gap-2">
            <button class="btn btn-outline-dark btn-xs" @click="showCompJson = !showCompJson">
              <i class="fas fa-code me-1"></i>{{ showCompJson ? 'Tampilkan Daftar Section' : 'Lihat Raw JSON' }}
            </button>
            <button class="btn btn-success btn-xs" @click="syncMissing('composition')" :disabled="syncingMode !== ''">
              <i class="fas" :class="syncingMode === 'composition' ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
              Sync Composition
            </button>
          </div>
        </div>

        <pre v-if="showCompJson" class="json-box mt-2">{{ JSON.stringify(detail.composition.payload, null, 2) }}</pre>
        <div v-else class="d-flex flex-column gap-2 mt-2">
          <div v-for="(sec, i) in (detail.composition.payload?.section || [])" :key="i" class="soap-item-row">
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <span class="fw-bold small">{{ sec.title }}</span>
                <span v-if="sec.code?.coding?.[0]?.code" class="code-badge">{{ sec.code.coding[0].code }}</span>
              </div>
              <span class="badge bg-light text-dark border extra-small">
                {{ sec.entry ? `${sec.entry.length} entry` : (sec.section ? `${sec.section.length} sub-section` : 'Narrative') }}
              </span>
            </div>

            <!-- Direct entries -->
            <div v-if="sec.entry?.length" class="comp-entries mt-2">
              <code v-for="(ent, ei) in sec.entry" :key="ei" class="comp-ref-chip">{{ ent.reference }}</code>
            </div>

            <!-- Direct narrative text -->
            <div v-if="sec.text?.div" class="small text-dark mt-2 comp-narrative">
              {{ stripHtml(sec.text.div) }}
            </div>

            <!-- Nested sub-sections -->
            <div v-if="sec.section?.length" class="comp-subsections mt-2">
              <div v-for="(sub, si) in sec.section" :key="si" class="comp-sub-row">
                <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span class="small fw-semibold text-dark">{{ sub.title }}</span>
                    <span v-if="sub.code?.coding?.[0]?.code" class="code-badge">{{ sub.code.coding[0].code }}</span>
                  </div>
                  <span class="badge extra-small" :class="sub.entry?.length ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-light text-muted border'">
                    {{ sub.entry?.length ? `${sub.entry.length} entry` : 'Narrative' }}
                  </span>
                </div>
                <div v-if="sub.entry?.length" class="comp-entries mt-1">
                  <code v-for="(ent, ei) in sub.entry" :key="ei" class="comp-ref-chip">{{ ent.reference }}</code>
                </div>
                <div v-else-if="sub.text?.div" class="extra-small text-muted mt-1 comp-narrative">
                  {{ stripHtml(sub.text.div) }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 3: BILLING & REKONSILIASI -->
      <div v-else-if="activeTab === 'billing'" class="soap-console-card">
        <div class="soap-header">
          <div>
            <h4 class="soap-title mb-0">Billing &amp; Rekonsiliasi Klaim</h4>
            <div class="small text-muted mt-1" v-if="detail.billing?.context">
              Account: <code>{{ detail.billing.context.id_account || 'Belum sync' }}</code> &bull;
              Encounter Patched: <strong>{{ detail.billing.context.encounter_patched ? 'Ya' : 'Belum' }}</strong> &bull;
              Invoice: <code>{{ detail.billing.context.id_invoice || 'Belum sync' }}</code>
            </div>
          </div>
          <button class="btn btn-success btn-xs" @click="syncMissing('billing')" :disabled="syncingMode !== '' || !detail.header.no_nota">
            <i class="fas" :class="syncingMode === 'billing' ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
            Sync Billing (Account &rarr; Invoice)
          </button>
        </div>

        <div v-if="!detail.billing" class="soap-empty py-4">Nota kasir belum diterbitkan untuk kunjungan ini.</div>
        <template v-else>
          <div class="recon-banner mb-3 mt-2">
            <div>
              <div class="meta-label">TOTAL NOTA KASIR RS</div>
              <div class="fs-5 fw-bold text-dark">{{ formatRupiah(detail.billing.summary.total_nota_rs) }}</div>
            </div>
            <div>
              <div class="meta-label">TOTAL INVOICE SATUSEHAT</div>
              <div class="fs-5 fw-bold text-primary">{{ formatRupiah(detail.billing.summary.total_items) }}</div>
            </div>
            <div>
              <div class="meta-label">STATUS KODE KPTL / KFA</div>
              <div class="small fw-bold">
                <span class="text-success">{{ detail.billing.summary.mapped_count }} Terkode</span>
                <span v-if="detail.billing.summary.unmapped_count > 0" class="text-warning-emphasis ms-2">
                  &bull; {{ detail.billing.summary.unmapped_count }} Fallback Text
                </span>
              </div>
            </div>
          </div>

          <div class="table-responsive border rounded">
            <table class="table table-sm align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th>Kategori</th>
                  <th>Item Tagihan</th>
                  <th>Kode KPTL / KFA</th>
                  <th class="text-center">Qty</th>
                  <th class="text-end">Subtotal</th>
                  <th class="text-center">Sync</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="it in detail.billing.items" :key="it.item_key">
                  <td><span class="badge bg-light text-dark border text-uppercase extra-small">{{ it.kategori }}</span></td>
                  <td class="small fw-semibold">{{ it.nama_item }}</td>
                  <td>
                    <code v-if="it.kode_standar" class="code-badge">{{ it.kode_standar }}</code>
                    <span v-else class="badge bg-secondary-subtle text-secondary extra-small">Fallback Text</span>
                  </td>
                  <td class="text-center small">{{ it.qty }}</td>
                  <td class="text-end small fw-bold">{{ formatRupiah(it.total_price) }}</td>
                  <td class="text-center">
                    <i class="fas" :class="it.id_charge_item ? 'fa-check-circle text-success' : 'fa-clock text-muted'"></i>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import Swal from 'sweetalert2'
import satuSehatService from '@/services/satuSehatService'

const today = new Date().toISOString().slice(0, 10)

const loadingList = ref(false)
const loadingDetail = ref(false)
const syncingMode = ref('')
const rows = ref([])
const detail = ref(null)
const activeTab = ref('soap')
const showCompJson = ref(false)

const filters = reactive({
  tglAwal: today,
  tglAkhir: today,
  jenis_layanan: '',
  keyword: '',
  page: 1,
  per_page: 15,
})

const pagination = reactive({ current_page: 1, last_page: 1, total: 0 })

const formatRupiah = (val) => 'Rp ' + Number(val || 0).toLocaleString('id-ID')

const stripHtml = (html) => {
  if (!html) return ''
  return String(html).replace(/<[^>]*>/g, '').trim()
}

const jenisBadgeClass = (jenis) => {
  if (jenis === 'IGD') return 'bg-danger-subtle text-danger border border-danger-subtle'
  if (jenis === 'Ranap') return 'bg-purple-subtle text-purple border'
  return 'bg-primary-subtle text-primary border border-primary-subtle'
}

const fetchList = async () => {
  loadingList.value = true
  try {
    const res = await satuSehatService.getConsoleKlaimList({ ...filters })
    if (res.data?.success) {
      rows.value = res.data.data?.data || []
      pagination.current_page = res.data.data?.current_page || 1
      pagination.last_page = res.data.data?.last_page || 1
      pagination.total = res.data.data?.total || 0
    }
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal memuat daftar kunjungan', 'error')
  } finally {
    loadingList.value = false
  }
}

const resetAndFetch = () => {
  filters.page = 1
  fetchList()
}

const changePage = (p) => {
  filters.page = p
  fetchList()
}

const openDetail = async (noRawat) => {
  loadingDetail.value = true
  showCompJson.value = false
  try {
    const res = await satuSehatService.getConsoleKlaimDetail(noRawat)
    if (res.data?.success) {
      detail.value = res.data
    }
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal memuat preview Console Klaim', 'error')
  } finally {
    loadingDetail.value = false
  }
}

const backToList = () => {
  detail.value = null
  fetchList()
}

const syncMissing = async (mode = 'all') => {
  if (!detail.value?.header?.no_rawat) return
  syncingMode.value = mode
  try {
    const res = await satuSehatService.syncConsoleKlaimMissing({
      no_rawat: detail.value.header.no_rawat,
      mode,
    })
    Swal.fire({
      icon: 'success',
      title: 'Selesai',
      text: res.data?.message || 'Sinkronisasi selesai',
      timer: 1800,
      showConfirmButton: false,
    })
    await openDetail(detail.value.header.no_rawat)
  } catch (err) {
    Swal.fire('Gagal', err?.response?.data?.message || 'Gagal menjalankan sinkronisasi', 'error')
  } finally {
    syncingMode.value = ''
  }
}

onMounted(fetchList)
</script>

<style scoped>
.console-klaim-page {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.header-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-left: 4px solid #16a34a;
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
  background: #f0fdf4;
  color: #16a34a;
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

.header-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.filter-card,
.table-card,
.patient-summary-card,
.soap-console-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1rem 1.25rem;
}

.table-card {
  padding: 0;
  overflow: hidden;
}

.filter-grid {
  display: grid;
  grid-template-columns: 160px 160px 160px 1fr;
  gap: 0.75rem;
}

@media (max-width: 992px) {
  .filter-grid { grid-template-columns: 1fr 1fr; }
  .filter-wide { grid-column: 1 / -1; }
}

.filter-item label {
  display: block;
  font-size: 0.72rem;
  font-weight: 600;
  color: #475569;
  margin-bottom: 0.25rem;
}

.patient-summary-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.readiness-box {
  text-align: center;
  padding: 0.55rem 1.15rem;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.readiness-score {
  font-size: 1.65rem;
  font-weight: 800;
  line-height: 1.1;
}

.detail-tabs {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.dtab-btn {
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
  padding: 0.55rem 1rem;
  border-radius: 9px;
  font-size: 0.82rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
}

.dtab-btn.active {
  background: #16a34a;
  color: #fff;
  border-color: #16a34a;
}

.tab-badge {
  font-size: 0.68rem;
  padding: 0.12rem 0.45rem;
  border-radius: 999px;
  font-weight: 700;
}

.soap-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.soap-title {
  color: #16a34a;
  font-size: 1.15rem;
  font-weight: 800;
}

.soap-section {
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 1rem;
  margin-bottom: 1rem;
}

.soap-letter {
  color: #16a34a;
  font-weight: 700;
  font-size: 0.95rem;
  margin-bottom: 0.65rem;
}

.soap-subblock {
  margin-bottom: 0.85rem;
}

.soap-subtitle {
  font-weight: 700;
  font-size: 0.84rem;
  color: #1e293b;
  margin-bottom: 0.35rem;
}

.soap-empty {
  color: #94a3b8;
  font-style: italic;
  font-size: 0.8rem;
}

.soap-item-row {
  border-left: 3px solid #94a3b8;
  background: #f8fafc;
  padding: 0.6rem 0.85rem;
  border-radius: 0 8px 8px 0;
}

.soap-list-rows {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.soap-grid-4 {
  display: grid;
  grid-template-columns: 1.6fr 1.2fr 0.9fr 1fr;
  gap: 0.75rem;
  align-items: center;
}

@media (max-width: 900px) {
  .soap-grid-4 { grid-template-columns: 1fr 1fr; }
}

.meta-label {
  font-size: 0.66rem;
  font-weight: 700;
  color: #94a3b8;
  letter-spacing: 0.03em;
}

.code-badge {
  background: #e2e8f0;
  color: #334155;
  padding: 0.1rem 0.4rem;
  border-radius: 5px;
  font-size: 0.72rem;
  font-family: monospace;
  font-weight: 600;
}

.res-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.res-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.18rem 0.5rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 600;
}

.pill-ok {
  background: #dcfce7;
  color: #166534;
  border: 1px solid #bbf7d0;
}

.pill-wait {
  background: #f1f5f9;
  color: #64748b;
  border: 1px solid #e2e8f0;
}

.bg-purple-subtle {
  background: #f3e8ff;
  color: #7e22ce;
  border-color: #e9d5ff !important;
}

.recon-banner {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 0.75rem 1rem;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
}

.json-box {
  background: #0f172a;
  color: #e2e8f0;
  padding: 0.85rem;
  border-radius: 8px;
  font-size: 0.72rem;
  max-height: 460px;
  overflow: auto;
}

.comp-entries {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.comp-ref-chip {
  background: #eef2ff;
  color: #3730a3;
  border: 1px solid #c7d2fe;
  padding: 0.12rem 0.45rem;
  border-radius: 5px;
  font-size: 0.71rem;
}

.comp-narrative {
  white-space: pre-wrap;
  line-height: 1.45;
  color: #475569;
}

.comp-subsections {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding-left: 0.85rem;
  border-left: 2px solid #cbd5e1;
}

.comp-sub-row {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 7px;
  padding: 0.45rem 0.7rem;
}

.extra-small {
  font-size: 0.73rem;
}

.btn-xs {
  padding: 0.26rem 0.6rem;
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
</style>
