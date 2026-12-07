<template>
  <div class="role-management">
    <!-- Top Header -->
    <div class="role-header d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
      <div class="d-flex align-items-center gap-3">
        <div class="header-badge">
          <i class="fas fa-user-shield"></i>
        </div>
        <div>
          <h1 class="page-title mb-0">Kelola Role &amp; Hak Akses</h1>
          <p class="page-subtitle mb-0">Atur struktur peran pengguna, penugasan pegawai, dan cakupan menu sistem</p>
        </div>
      </div>

      <div class="d-flex align-items-center gap-2 flex-wrap">
        <button class="btn btn-light border btn-sm px-3 py-2 fw-semibold action-btn" @click="openAssignModal()">
          <i class="fas fa-user-plus text-primary me-2"></i>
          <span>{{ isMobile ? 'Assign' : 'Assign User' }}</span>
        </button>
        <button class="btn btn-primary btn-sm px-3 py-2 fw-semibold action-btn shadow-sm" @click="openCreateModal">
          <i class="fas fa-plus me-2"></i>
          <span>{{ isMobile ? 'Tambah' : 'Tambah Role' }}</span>
        </button>
      </div>
    </div>

    <!-- KPI Summary Row -->
    <div class="row g-3 mb-3">
      <div class="col-6 col-lg-3">
        <div
          class="kpi-card"
          :class="{ active: statusFilter === 'all' }"
          @click="statusFilter = 'all'"
        >
          <div class="kpi-icon bg-primary-subtle text-primary">
            <i class="fas fa-layer-group"></i>
          </div>
          <div>
            <div class="kpi-label">Total Role</div>
            <div class="kpi-value">{{ allRoles.length }}</div>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div
          class="kpi-card"
          :class="{ active: statusFilter === 'assigned' }"
          @click="statusFilter = 'assigned'"
        >
          <div class="kpi-icon bg-success-subtle text-success">
            <i class="fas fa-check-circle"></i>
          </div>
          <div>
            <div class="kpi-label">Role Aktif Dipakai</div>
            <div class="kpi-value">{{ usedRolesCount }}</div>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div
          class="kpi-card"
          :class="{ active: statusFilter === 'empty' }"
          @click="statusFilter = 'empty'"
        >
          <div class="kpi-icon bg-warning-subtle text-warning-emphasis">
            <i class="fas fa-user-slash"></i>
          </div>
          <div>
            <div class="kpi-label">Belum Ada User</div>
            <div class="kpi-value">{{ emptyRolesCount }}</div>
          </div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="kpi-card" @click="openAssignModal()">
          <div class="kpi-icon bg-info-subtle text-info-emphasis">
            <i class="fas fa-users"></i>
          </div>
          <div>
            <div class="kpi-label">Total Penugasan</div>
            <div class="kpi-value">{{ roleStore.userRoles.length }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Filter & View Toolbar -->
    <div class="toolbar-card mb-3">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <!-- Search + Filter Pills -->
        <div class="d-flex flex-wrap align-items-center gap-2 flex-grow-1">
          <div class="search-wrap">
            <i class="fas fa-search search-icon"></i>
            <input
              v-model="roleSearchQuery"
              type="text"
              class="form-control form-control-sm search-input"
              placeholder="Cari nama role atau deskripsi..."
            />
            <button
              v-if="roleSearchQuery"
              type="button"
              class="search-clear"
              @click="roleSearchQuery = ''"
            >
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="filter-pills">
            <button
              type="button"
              class="pill-btn"
              :class="{ active: statusFilter === 'all' }"
              @click="statusFilter = 'all'"
            >
              Semua <span class="pill-count">{{ allRoles.length }}</span>
            </button>
            <button
              type="button"
              class="pill-btn"
              :class="{ active: statusFilter === 'assigned' }"
              @click="statusFilter = 'assigned'"
            >
              Ada User <span class="pill-count">{{ usedRolesCount }}</span>
            </button>
            <button
              type="button"
              class="pill-btn"
              :class="{ active: statusFilter === 'empty' }"
              @click="statusFilter = 'empty'"
            >
              Kosong <span class="pill-count">{{ emptyRolesCount }}</span>
            </button>
          </div>
        </div>

        <!-- Sort + View Toggle -->
        <div class="d-flex align-items-center gap-2">
          <select v-model="sortBy" class="form-select form-select-sm sort-select">
            <option value="name">Urut: Nama (A-Z)</option>
            <option value="users_desc">Urut: User Terbanyak</option>
            <option value="menus_desc">Urut: Menu Terbanyak</option>
            <option value="newest">Urut: Terbaru</option>
          </select>

          <div class="view-toggle" role="group" aria-label="Mode Tampilan">
            <button
              type="button"
              class="view-btn"
              :class="{ active: viewMode === 'grid' }"
              title="Tampilan Kartu"
              @click="viewMode = 'grid'"
            >
              <i class="fas fa-th-large"></i>
            </button>
            <button
              type="button"
              class="view-btn"
              :class="{ active: viewMode === 'table' }"
              title="Tampilan Tabel Ringkas"
              @click="viewMode = 'table'"
            >
              <i class="fas fa-list"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Content States -->
    <div v-if="roleStore.loading && allRoles.length === 0" class="state-box">
      <div class="spinner-border text-primary mb-3" role="status"></div>
      <div class="fw-semibold text-dark">Memuat daftar role...</div>
      <div class="small text-muted">Mengambil data peran dan penugasan pengguna</div>
    </div>

    <div v-else-if="error" class="alert alert-danger border-0 shadow-sm rounded-3 d-flex align-items-center gap-2">
      <i class="fas fa-exclamation-triangle"></i>
      <span>{{ error }}</span>
      <button class="btn btn-sm btn-outline-danger ms-auto" @click="fetchRoles">Coba Lagi</button>
    </div>

    <div v-else-if="filteredRoles.length === 0" class="state-box">
      <div class="empty-circle mb-3">
        <i class="fas fa-search"></i>
      </div>
      <h6 class="fw-bold text-dark mb-1">Tidak ada role yang cocok</h6>
      <p class="small text-muted mb-3">Coba ubah kata kunci pencarian atau reset filter yang aktif.</p>
      <button
        v-if="roleSearchQuery || statusFilter !== 'all'"
        class="btn btn-sm btn-outline-primary"
        @click="roleSearchQuery = ''; statusFilter = 'all'"
      >
        Reset Filter
      </button>
    </div>

    <!-- ==================== GRID VIEW ==================== -->
    <div v-else-if="viewMode === 'grid'" class="row g-3">
      <div
        v-for="role in filteredRoles"
        :key="role.id_role"
        class="col-xl-4 col-md-6"
      >
        <div class="role-card h-100">
          <div class="card-accent" :style="{ background: getRoleAccent(role.id_role) }"></div>

          <div class="role-card-body">
            <!-- Top Row: Avatar + Title + Quick Edit/Delete -->
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div class="d-flex align-items-center gap-2 min-w-0">
                <div class="role-avatar" :style="{ background: getRoleSoftBg(role.id_role), color: getRoleColor(role.id_role) }">
                  {{ getInitials(role.nama_role) }}
                </div>
                <div class="min-w-0">
                  <div class="d-flex align-items-center gap-2">
                    <h6 class="role-name mb-0 text-truncate" :title="role.nama_role">{{ role.nama_role }}</h6>
                  </div>
                  <span class="role-id-tag">ID #{{ role.id_role }} · {{ formatShortDate(role.created_at) }}</span>
                </div>
              </div>

              <div class="icon-actions">
                <button type="button" class="icon-btn" title="Edit Role" @click="editRole(role)">
                  <i class="fas fa-pen"></i>
                </button>
                <button type="button" class="icon-btn danger" title="Hapus Role" @click="confirmDelete(role)">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </div>
            </div>

            <!-- Description -->
            <p class="role-desc mb-3" :class="{ 'text-muted fst-italic': !role.deskripsi }">
              {{ role.deskripsi || 'Belum ada deskripsi untuk role ini.' }}
            </p>

            <!-- Interactive Stat Chips -->
            <div class="row g-2 mb-3">
              <div class="col-6">
                <button type="button" class="stat-chip w-100" @click="viewRoleUsers(role)">
                  <span class="stat-chip-icon bg-primary-subtle text-primary">
                    <i class="fas fa-users"></i>
                  </span>
                  <div class="text-start">
                    <div class="stat-chip-num">{{ role.user_count || 0 }}</div>
                    <div class="stat-chip-lbl">Pengguna</div>
                  </div>
                </button>
              </div>
              <div class="col-6">
                <button type="button" class="stat-chip w-100" @click="viewRoleMenus(role)">
                  <span class="stat-chip-icon bg-info-subtle text-info-emphasis">
                    <i class="fas fa-bars"></i>
                  </span>
                  <div class="text-start">
                    <div class="stat-chip-num">{{ role.menu_count || 0 }}</div>
                    <div class="stat-chip-lbl">Menu Akses</div>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <!-- Clean Single Footer -->
          <div class="role-card-footer">
            <button type="button" class="footer-action" @click="managePermissions(role)">
              <i class="fas fa-key me-1"></i> Atur Akses Menu
            </button>
            <div class="footer-divider"></div>
            <button type="button" class="footer-action" @click="viewRoleUsers(role)">
              <i class="fas fa-user-cog me-1"></i> Kelola User
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== TABLE VIEW ==================== -->
    <div v-else class="card border-0 shadow-sm rounded-4 overflow-hidden">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0 modern-table">
          <thead>
            <tr>
              <th style="width: 72px;">ID</th>
              <th>Nama Role &amp; Deskripsi</th>
              <th class="text-center" style="width: 120px;">Pengguna</th>
              <th class="text-center" style="width: 120px;">Menu Akses</th>
              <th style="width: 140px;">Dibuat</th>
              <th class="text-end" style="width: 220px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="role in filteredRoles" :key="role.id_role">
              <td><span class="badge bg-light text-secondary border">#{{ role.id_role }}</span></td>
              <td>
                <div class="d-flex align-items-center gap-2">
                  <div class="role-avatar sm" :style="{ background: getRoleSoftBg(role.id_role), color: getRoleColor(role.id_role) }">
                    {{ getInitials(role.nama_role) }}
                  </div>
                  <div>
                    <div class="fw-semibold text-dark">{{ role.nama_role }}</div>
                    <div class="small text-muted text-truncate" style="max-width: 360px;">
                      {{ role.deskripsi || 'Tidak ada deskripsi' }}
                    </div>
                  </div>
                </div>
              </td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-xs rounded-pill px-2 fw-semibold"
                  :class="(role.user_count || 0) > 0 ? 'btn-primary-soft' : 'btn-light text-muted border'"
                  @click="viewRoleUsers(role)"
                >
                  <i class="fas fa-users me-1"></i>{{ role.user_count || 0 }}
                </button>
              </td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-xs rounded-pill px-2 fw-semibold btn-info-soft"
                  @click="viewRoleMenus(role)"
                >
                  <i class="fas fa-bars me-1"></i>{{ role.menu_count || 0 }}
                </button>
              </td>
              <td class="small text-muted text-nowrap">{{ formatShortDate(role.created_at) }}</td>
              <td class="text-end text-nowrap">
                <button type="button" class="btn btn-xs btn-outline-primary me-1" @click="managePermissions(role)" title="Atur Akses Menu">
                  <i class="fas fa-key me-1"></i>Akses
                </button>
                <button type="button" class="btn btn-xs btn-outline-secondary me-1" @click="editRole(role)" title="Edit Role">
                  <i class="fas fa-pen"></i>
                </button>
                <button type="button" class="btn btn-xs btn-outline-danger" @click="confirmDelete(role)" title="Hapus Role">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ==================== MODAL: CREATE / EDIT ROLE ==================== -->
    <div v-if="showCreateModal" class="custom-modal-backdrop" @click.self="closeModal">
      <div class="custom-modal-dialog">
        <div class="custom-modal-header">
          <div class="d-flex align-items-center gap-2">
            <div class="modal-icon bg-primary-subtle text-primary">
              <i class="fas" :class="isEditing ? 'fa-pen' : 'fa-plus'"></i>
            </div>
            <div>
              <h6 class="mb-0 fw-bold">{{ isEditing ? 'Edit Role' : 'Tambah Role Baru' }}</h6>
              <small class="text-muted">{{ isEditing ? 'Perbarui informasi role yang dipilih' : 'Buat peran baru untuk pengelompokan hak akses' }}</small>
            </div>
          </div>
          <button type="button" class="btn-close" @click="closeModal"></button>
        </div>
        <div class="custom-modal-body">
          <form @submit.prevent="saveRole">
            <div class="mb-3">
              <label class="form-label small fw-semibold">Nama Role <span class="text-danger">*</span></label>
              <input
                v-model="formData.nama_role"
                type="text"
                class="form-control"
                :class="{ 'is-invalid': errors.nama_role }"
                placeholder="Contoh: Kepala Instalasi Farmasi"
                required
              />
              <div v-if="errors.nama_role" class="invalid-feedback">{{ errors.nama_role }}</div>
            </div>
            <div class="mb-0">
              <label class="form-label small fw-semibold">Deskripsi</label>
              <textarea
                v-model="formData.deskripsi"
                class="form-control"
                :class="{ 'is-invalid': errors.deskripsi }"
                rows="3"
                placeholder="Jelaskan tanggung jawab atau cakupan akses role ini..."
              ></textarea>
              <div v-if="errors.deskripsi" class="invalid-feedback">{{ errors.deskripsi }}</div>
            </div>
          </form>
        </div>
        <div class="custom-modal-footer">
          <button type="button" class="btn btn-light border btn-sm px-3" @click="closeModal">Batal</button>
          <button type="button" class="btn btn-primary btn-sm px-3 fw-semibold" :disabled="roleStore.loading" @click="saveRole">
            <span v-if="roleStore.loading" class="spinner-border spinner-border-sm me-2"></span>
            {{ isEditing ? 'Simpan Perubahan' : 'Buat Role' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL: DELETE CONFIRMATION ==================== -->
    <div v-if="showDeleteModal" class="custom-modal-backdrop" @click.self="showDeleteModal = false">
      <div class="custom-modal-dialog sm">
        <div class="custom-modal-header">
          <div class="d-flex align-items-center gap-2">
            <div class="modal-icon bg-danger-subtle text-danger">
              <i class="fas fa-trash-alt"></i>
            </div>
            <h6 class="mb-0 fw-bold">Hapus Role</h6>
          </div>
          <button type="button" class="btn-close" @click="showDeleteModal = false"></button>
        </div>
        <div class="custom-modal-body">
          <p class="mb-2">
            Apakah Anda yakin ingin menghapus role <strong>{{ roleToDelete?.nama_role }}</strong>?
          </p>
          <div v-if="getUserCountForRole(roleToDelete?.id_role) > 0" class="alert alert-warning border-0 small mb-0">
            <i class="fas fa-exclamation-triangle me-2"></i>
            Role ini masih digunakan oleh <strong>{{ getUserCountForRole(roleToDelete?.id_role) }} pengguna</strong>. Menghapus role akan mencabut akses menu mereka.
          </div>
        </div>
        <div class="custom-modal-footer">
          <button type="button" class="btn btn-light border btn-sm px-3" @click="showDeleteModal = false">Batal</button>
          <button type="button" class="btn btn-danger btn-sm px-3 fw-semibold" :disabled="roleStore.loading" @click="deleteRole">
            <span v-if="roleStore.loading" class="spinner-border spinner-border-sm me-2"></span>
            Ya, Hapus
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL: ROLE USERS ==================== -->
    <div v-if="showUsersModal" class="custom-modal-backdrop" @click.self="showUsersModal = false">
      <div class="custom-modal-dialog lg">
        <div class="custom-modal-header">
          <div class="d-flex align-items-center gap-2">
            <div class="modal-icon bg-primary-subtle text-primary">
              <i class="fas fa-users"></i>
            </div>
            <div>
              <h6 class="mb-0 fw-bold">Pengguna Role: {{ selectedRole?.nama_role }}</h6>
              <small class="text-muted">{{ roleUsers.length }} pegawai terdaftar pada role ini</small>
            </div>
          </div>
          <button type="button" class="btn-close" @click="showUsersModal = false"></button>
        </div>
        <div class="custom-modal-body">
          <div class="d-flex flex-wrap gap-2 mb-3">
            <div class="search-wrap flex-grow-1">
              <i class="fas fa-search search-icon"></i>
              <input
                v-model="userSearchQuery"
                type="text"
                class="form-control form-control-sm search-input"
                placeholder="Cari nama pegawai atau NIP..."
              />
            </div>
            <button type="button" class="btn btn-primary btn-sm px-3 fw-semibold" @click="assignUserToRole">
              <i class="fas fa-user-plus me-1"></i> Tambah User ke Role Ini
            </button>
          </div>

          <div v-if="roleStore.loading" class="text-center py-4 text-muted">
            <div class="spinner-border spinner-border-sm text-primary me-2"></div> Memuat pengguna...
          </div>

          <div v-else-if="filteredRoleUsers.length === 0" class="text-center py-4 text-muted">
            <i class="fas fa-user-friends fa-2x mb-2 opacity-25"></i>
            <div class="small">Belum ada pengguna yang cocok di role ini.</div>
          </div>

          <div v-else class="table-responsive" style="max-height: 52vh;">
            <table class="table table-hover table-sm align-middle mb-0 small">
              <thead class="table-light sticky-top">
                <tr>
                  <th>Pegawai</th>
                  <th>Jabatan</th>
                  <th>Departemen</th>
                  <th class="text-end">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="user in filteredRoleUsers" :key="user.nip">
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <div class="user-mini-avatar">{{ getInitials(user.nama) }}</div>
                      <div>
                        <div class="fw-semibold text-dark">{{ user.nama }}</div>
                        <small class="text-muted font-monospace">{{ user.nip }}</small>
                      </div>
                    </div>
                  </td>
                  <td>{{ user.nama_jabatan || '-' }}</td>
                  <td>{{ user.departemen || '-' }}</td>
                  <td class="text-end">
                    <button
                      type="button"
                      class="btn btn-xs btn-outline-danger"
                      title="Keluarkan dari role"
                      @click="removeUserFromRole(user)"
                    >
                      <i class="fas fa-user-minus me-1"></i>Hapus
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="custom-modal-footer">
          <button type="button" class="btn btn-light border btn-sm px-3" @click="showUsersModal = false">Tutup</button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL: ASSIGN USER ==================== -->
    <div v-if="showUserAssignmentModal" class="custom-modal-backdrop" @click.self="showUserAssignmentModal = false">
      <div class="custom-modal-dialog lg overflow-visible-modal">
        <div class="custom-modal-header">
          <div class="d-flex align-items-center gap-2">
            <div class="modal-icon bg-primary-subtle text-primary">
              <i class="fas fa-user-plus"></i>
            </div>
            <div>
              <h6 class="mb-0 fw-bold">Assign User ke Role</h6>
              <small class="text-muted">Tetapkan pegawai agar mendapatkan akses menu sesuai role</small>
            </div>
          </div>
          <button type="button" class="btn-close" @click="showUserAssignmentModal = false"></button>
        </div>
        <div class="custom-modal-body" style="overflow: visible;">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label small fw-semibold">Pilih Pegawai <span class="text-danger">*</span></label>
              <v-select
                v-model="userAssignment.nip"
                :options="availablePegawai"
                label="nama"
                :reduce="p => p.nip"
                placeholder="-- Cari & Pilih Pegawai --"
                class="modern-v-select"
                :class="{ 'is-invalid': errors.nip }"
              >
                <template #option="option">
                  <div class="d-flex flex-column">
                    <span class="fw-semibold">{{ option.nama }}</span>
                    <small class="text-muted">{{ option.nip }}</small>
                  </div>
                </template>
              </v-select>
              <div v-if="errors.nip" class="text-danger small mt-1">{{ errors.nip }}</div>
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-semibold">Pilih Role <span class="text-danger">*</span></label>
              <v-select
                v-model="userAssignment.id_role"
                :options="roleStore.roles"
                label="nama_role"
                :reduce="r => r.id_role"
                placeholder="-- Pilih Role --"
                class="modern-v-select"
                :class="{ 'is-invalid': errors.id_role }"
              />
              <div v-if="errors.id_role" class="text-danger small mt-1">{{ errors.id_role }}</div>
            </div>
          </div>
          <div class="alert alert-info border-0 small mt-3 mb-0 py-2">
            <i class="fas fa-info-circle me-2"></i>
            Pegawai yang dipilih akan langsung memperoleh akses ke seluruh menu yang terhubung dengan role ini.
          </div>
        </div>
        <div class="custom-modal-footer">
          <button type="button" class="btn btn-light border btn-sm px-3" @click="showUserAssignmentModal = false">Batal</button>
          <button type="button" class="btn btn-primary btn-sm px-3 fw-semibold" :disabled="roleStore.loading" @click="saveUserAssignment">
            <span v-if="roleStore.loading" class="spinner-border spinner-border-sm me-2"></span>
            Assign User
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL: ROLE MENUS ==================== -->
    <div v-if="showMenusModal" class="custom-modal-backdrop" @click.self="showMenusModal = false">
      <div class="custom-modal-dialog lg">
        <div class="custom-modal-header">
          <div class="d-flex align-items-center gap-2">
            <div class="modal-icon bg-info-subtle text-info-emphasis">
              <i class="fas fa-bars"></i>
            </div>
            <div>
              <h6 class="mb-0 fw-bold">Akses Menu: {{ selectedRole?.nama_role }}</h6>
              <small class="text-muted">{{ roleMenus.length }} menu terdaftar pada role ini</small>
            </div>
          </div>
          <button type="button" class="btn-close" @click="showMenusModal = false"></button>
        </div>
        <div class="custom-modal-body">
          <div class="d-flex flex-wrap gap-2 mb-3">
            <div class="search-wrap flex-grow-1">
              <i class="fas fa-search search-icon"></i>
              <input
                v-model="menuSearchQuery"
                type="text"
                class="form-control form-control-sm search-input"
                placeholder="Cari nama menu atau route..."
              />
            </div>
            <button type="button" class="btn btn-primary btn-sm px-3 fw-semibold" @click="goToRoleMenuPage(selectedRole)">
              <i class="fas fa-key me-1"></i> Kelola Hak Akses Menu
            </button>
          </div>

          <div v-if="roleStore.loading" class="text-center py-4 text-muted">
            <div class="spinner-border spinner-border-sm text-primary me-2"></div> Memuat menu...
          </div>

          <div v-else-if="filteredRoleMenus.length === 0" class="text-center py-4 text-muted">
            <i class="fas fa-list fa-2x mb-2 opacity-25"></i>
            <div class="small">Belum ada menu yang cocok pada role ini.</div>
          </div>

          <div v-else class="table-responsive" style="max-height: 52vh;">
            <table class="table table-hover table-sm align-middle mb-0 small">
              <thead class="table-light sticky-top">
                <tr>
                  <th>Nama Menu</th>
                  <th>Route</th>
                  <th class="text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="menu in filteredRoleMenus" :key="menu.id_menu">
                  <td class="fw-semibold text-dark">
                    <span class="me-2">{{ isEmoji(menu.icon) ? menu.icon : '' }}</span>
                    <i v-if="menu.icon && !isEmoji(menu.icon)" :class="menu.icon" class="me-2 text-muted"></i>
                    {{ menu.nama_menu }}
                  </td>
                  <td><code class="text-primary">{{ menu.route || '-' }}</code></td>
                  <td class="text-center">
                    <span class="badge rounded-pill" :class="menu.is_active ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'">
                      {{ menu.is_active ? 'Aktif' : 'Non-aktif' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="custom-modal-footer">
          <button type="button" class="btn btn-light border btn-sm px-3" @click="showMenusModal = false">Tutup</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useRoleStore } from '../../stores/role'
import { useAuthStore } from '../../stores/auth'
import { showToast } from '../../utils/notification'

const router = useRouter()
const roleStore = useRoleStore()
const authStore = useAuthStore()

// Responsiveness
const isMobile = ref(false)
const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768
}

// UI State
const viewMode = ref('grid')
const statusFilter = ref('all')
const sortBy = ref('name')
const roleSearchQuery = ref('')
const userSearchQuery = ref('')
const menuSearchQuery = ref('')

// Modals
const showCreateModal = ref(false)
const showDeleteModal = ref(false)
const showUsersModal = ref(false)
const showMenusModal = ref(false)
const showUserAssignmentModal = ref(false)
const isEditing = ref(false)
const error = ref(null)

const formData = ref({
  id_role: null,
  nama_role: '',
  deskripsi: ''
})

const userAssignment = ref({
  nip: '',
  id_role: ''
})

const errors = ref({})
const roleToDelete = ref(null)
const selectedRole = ref(null)
const roleUsers = ref([])
const roleMenus = ref([])

// Color palette for deterministic subtle accents per role
const palette = [
  { main: '#2563eb', soft: '#eff6ff', grad: 'linear-gradient(90deg, #2563eb, #60a5fa)' },
  { main: '#7c3aed', soft: '#f5f3ff', grad: 'linear-gradient(90deg, #7c3aed, #a78bfa)' },
  { main: '#059669', soft: '#ecfdf5', grad: 'linear-gradient(90deg, #059669, #34d399)' },
  { main: '#0891b2', soft: '#ecfeff', grad: 'linear-gradient(90deg, #0891b2, #22d3ee)' },
  { main: '#d97706', soft: '#fffbeb', grad: 'linear-gradient(90deg, #d97706, #fbbf24)' },
  { main: '#e11d48', soft: '#fff1f2', grad: 'linear-gradient(90deg, #e11d48, #fb7185)' },
]
const getRoleAccent = (id) => palette[(Number(id) || 0) % palette.length].grad
const getRoleSoftBg = (id) => palette[(Number(id) || 0) % palette.length].soft
const getRoleColor = (id) => palette[(Number(id) || 0) % palette.length].main

const getInitials = (name) => {
  if (!name) return '?'
  const parts = String(name).trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

const isEmoji = (str) => {
  if (!str) return false
  return !str.includes('fa-') && !str.includes('bi-')
}

// Computed
const allRoles = computed(() => roleStore.rolesWithUserCount || [])
const usedRolesCount = computed(() => allRoles.value.filter(r => (r.user_count || 0) > 0).length)
const emptyRolesCount = computed(() => allRoles.value.filter(r => (r.user_count || 0) === 0).length)

const getUserCountForRole = (roleId) => {
  return roleStore.userRoles.filter(ur => ur.id_role === roleId).length
}

const filteredRoles = computed(() => {
  let list = [...allRoles.value]

  if (statusFilter.value === 'assigned') {
    list = list.filter(r => (r.user_count || 0) > 0)
  } else if (statusFilter.value === 'empty') {
    list = list.filter(r => (r.user_count || 0) === 0)
  }

  if (roleSearchQuery.value.trim()) {
    const q = roleSearchQuery.value.toLowerCase().trim()
    list = list.filter(r =>
      (r.nama_role || '').toLowerCase().includes(q) ||
      (r.deskripsi || '').toLowerCase().includes(q) ||
      String(r.id_role).includes(q)
    )
  }

  list.sort((a, b) => {
    if (sortBy.value === 'users_desc') return (b.user_count || 0) - (a.user_count || 0)
    if (sortBy.value === 'menus_desc') return (b.menu_count || 0) - (a.menu_count || 0)
    if (sortBy.value === 'newest') return new Date(b.created_at || 0) - new Date(a.created_at || 0)
    return (a.nama_role || '').localeCompare(b.nama_role || '', 'id')
  })

  return list
})

const filteredRoleUsers = computed(() => {
  if (!userSearchQuery.value.trim()) return roleUsers.value
  const q = userSearchQuery.value.toLowerCase().trim()
  return roleUsers.value.filter(u =>
    (u.nama || '').toLowerCase().includes(q) ||
    (u.nip || '').toLowerCase().includes(q)
  )
})

const filteredRoleMenus = computed(() => {
  if (!menuSearchQuery.value.trim()) return roleMenus.value
  const q = menuSearchQuery.value.toLowerCase().trim()
  return roleMenus.value.filter(m =>
    (m.nama_menu || '').toLowerCase().includes(q) ||
    (m.route || '').toLowerCase().includes(q)
  )
})

const availablePegawai = computed(() => roleStore.pegawai)

// Methods
const fetchRoles = async () => {
  try {
    error.value = null
    await roleStore.fetchAllRoles()
    await roleStore.fetchAllUserRoles()
  } catch (err) {
    error.value = 'Gagal memuat data role'
    console.error('Error fetching roles:', err)
  }
}

const fetchPegawai = async () => {
  try {
    await roleStore.fetchAllPegawai()
  } catch (err) {
    console.error('Error fetching pegawai:', err)
  }
}

const openCreateModal = () => {
  isEditing.value = false
  formData.value = { id_role: null, nama_role: '', deskripsi: '' }
  errors.value = {}
  showCreateModal.value = true
}

const openAssignModal = (roleId = '') => {
  userAssignment.value = { nip: '', id_role: roleId || '' }
  errors.value = {}
  showUserAssignmentModal.value = true
}

const editRole = (role) => {
  isEditing.value = true
  formData.value = { ...role }
  showCreateModal.value = true
  errors.value = {}
}

const closeModal = () => {
  showCreateModal.value = false
  isEditing.value = false
  formData.value = { id_role: null, nama_role: '', deskripsi: '' }
  errors.value = {}
}

const validateRoleForm = () => {
  errors.value = {}
  if (!formData.value.nama_role.trim()) {
    errors.value.nama_role = 'Nama role wajib diisi'
  }
  return Object.keys(errors.value).length === 0
}

const saveRole = async () => {
  if (!validateRoleForm()) return
  try {
    const roleData = { ...formData.value }
    delete roleData.id_role

    const result = isEditing.value
      ? await roleStore.updateRole(formData.value.id_role, roleData)
      : await roleStore.createRole(roleData)

    if (result.success) {
      showToast(isEditing.value ? 'Role berhasil diperbarui' : 'Role berhasil ditambahkan', 'success')
      closeModal()
      await fetchRoles()
    } else {
      showToast(result.error || 'Gagal menyimpan role', 'error')
    }
  } catch (err) {
    showToast('Terjadi kesalahan saat menyimpan role', 'error')
    console.error('Error saving role:', err)
  }
}

const confirmDelete = (role) => {
  roleToDelete.value = role
  showDeleteModal.value = true
}

const deleteRole = async () => {
  if (!roleToDelete.value) return
  try {
    const result = await roleStore.deleteRole(roleToDelete.value.id_role)
    if (result.success) {
      showToast('Role berhasil dihapus', 'success')
      showDeleteModal.value = false
      roleToDelete.value = null
      await fetchRoles()
    } else {
      showToast(result.error || 'Gagal menghapus role', 'error')
    }
  } catch (err) {
    showToast('Terjadi kesalahan saat menghapus role', 'error')
    console.error('Error deleting role:', err)
  }
}

const viewRoleUsers = async (role) => {
  selectedRole.value = role
  userSearchQuery.value = ''
  try {
    const userInRole = roleStore.getUsersInRole(role.id_role)
    if (userInRole.length === 0 && roleStore.pegawai.length === 0) {
      await fetchPegawai()
    }
    roleUsers.value = userInRole
    showUsersModal.value = true
  } catch (err) {
    showToast('Gagal memuat data pengguna', 'error')
    console.error('Error fetching role users:', err)
  }
}

const viewRoleMenus = async (role) => {
  selectedRole.value = role
  menuSearchQuery.value = ''
  try {
    const result = await roleStore.getRolePermissions(role.id_role)
    roleMenus.value = result.success && result.data
      ? result.data.map(rm => rm.menu).filter(menu => menu != null)
      : []
    showMenusModal.value = true
  } catch (err) {
    showToast('Gagal memuat data menu', 'error')
    console.error('Error fetching role menus:', err)
    roleMenus.value = []
  }
}

const removeUserFromRole = async (user) => {
  if (!selectedRole.value) return
  try {
    const result = await roleStore.removeRoleFromPegawai(user.nip, selectedRole.value.id_role)
    if (result.success) {
      showToast('User berhasil dikeluarkan dari role', 'success')
      roleUsers.value = roleUsers.value.filter(u => u.nip !== user.nip)
      await fetchRoles()
    } else {
      showToast(result.error || 'Gagal menghapus user dari role', 'error')
    }
  } catch (err) {
    showToast('Terjadi kesalahan saat menghapus user dari role', 'error')
    console.error('Error removing user from role:', err)
  }
}

const validateUserAssignment = () => {
  errors.value = {}
  if (!userAssignment.value.nip) errors.value.nip = 'Pegawai wajib dipilih'
  if (!userAssignment.value.id_role) errors.value.id_role = 'Role wajib dipilih'
  return Object.keys(errors.value).length === 0
}

const saveUserAssignment = async () => {
  if (!validateUserAssignment()) return
  try {
    const userId = authStore.user?.id_user || 1
    const result = await roleStore.assignRoleToPegawai(
      userAssignment.value.nip,
      userAssignment.value.id_role,
      userId
    )
    if (result.success) {
      showToast('User berhasil ditambahkan ke role', 'success')
      userAssignment.value = { nip: '', id_role: '' }
      showUserAssignmentModal.value = false
      await fetchRoles()
    } else {
      showToast(result.error || 'Gagal menambahkan user ke role', 'error')
    }
  } catch (err) {
    showToast('Terjadi kesalahan saat menambahkan user ke role', 'error')
    console.error('Error assigning user to role:', err)
  }
}

const assignUserToRole = () => {
  showUsersModal.value = false
  openAssignModal(selectedRole.value?.id_role || '')
}

const managePermissions = (role) => {
  router.push({ path: '/admin/role-menu', query: { role_id: role.id_role } })
}

const goToRoleMenuPage = (role) => {
  showMenusModal.value = false
  router.push({ path: '/admin/role-menu', query: role ? { role_id: role.id_role } : {} })
}

const formatShortDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

onMounted(async () => {
  await fetchRoles()
  await fetchPegawai()
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.role-management {
  padding-bottom: 2rem;
}

/* Header */
.role-header {
  background: #ffffff;
  padding: 1.15rem 1.35rem;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}
.header-badge {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: linear-gradient(135deg, #2563eb, #4f46e5);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
  flex-shrink: 0;
  box-shadow: 0 6px 14px rgba(37, 99, 235, 0.22);
}
.page-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}
.page-subtitle {
  font-size: 0.82rem;
  color: #64748b;
}
.action-btn {
  border-radius: 10px;
  font-size: 0.82rem;
}

/* KPI Cards */
.kpi-card {
  background: #fff;
  border: 1.5px solid #e2e8f0;
  border-radius: 14px;
  padding: 0.9rem 1rem;
  display: flex;
  align-items: center;
  gap: 0.85rem;
  cursor: pointer;
  transition: all 0.18s ease;
}
.kpi-card:hover {
  border-color: #cbd5e1;
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.06);
}
.kpi-card.active {
  border-color: #2563eb;
  background: #f8fbff;
}
.kpi-icon {
  width: 40px;
  height: 40px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  flex-shrink: 0;
}
.kpi-label {
  font-size: 0.74rem;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.kpi-value {
  font-size: 1.35rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.2;
}

/* Toolbar */
.toolbar-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 0.75rem 1rem;
}
.search-wrap {
  position: relative;
  min-width: 240px;
}
.search-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  font-size: 0.8rem;
  pointer-events: none;
}
.search-input {
  padding-left: 32px;
  padding-right: 28px;
  border-radius: 10px;
  border-color: #e2e8f0;
  background: #f8fafc;
}
.search-input:focus {
  background: #fff;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
}
.search-clear {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  border: 0;
  background: transparent;
  color: #94a3b8;
  font-size: 0.75rem;
  padding: 2px 4px;
}
.filter-pills {
  display: inline-flex;
  background: #f1f5f9;
  padding: 3px;
  border-radius: 10px;
  gap: 2px;
}
.pill-btn {
  border: 0;
  background: transparent;
  color: #475569;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 8px;
  transition: all 0.15s ease;
}
.pill-btn.active {
  background: #fff;
  color: #1d4ed8;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}
.pill-count {
  font-size: 0.7rem;
  background: rgba(148, 163, 184, 0.2);
  padding: 1px 6px;
  border-radius: 99px;
  margin-left: 3px;
}
.sort-select {
  width: auto;
  border-radius: 10px;
  border-color: #e2e8f0;
  font-size: 0.8rem;
}
.view-toggle {
  display: inline-flex;
  background: #f1f5f9;
  padding: 3px;
  border-radius: 10px;
}
.view-btn {
  border: 0;
  background: transparent;
  color: #64748b;
  width: 32px;
  height: 28px;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.82rem;
}
.view-btn.active {
  background: #fff;
  color: #2563eb;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

/* Role Cards */
.role-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}
.role-card:hover {
  transform: translateY(-3px);
  border-color: #cbd5e1;
  box-shadow: 0 12px 24px rgba(15, 23, 42, 0.07);
}
.card-accent {
  height: 4px;
  width: 100%;
}
.role-card-body {
  padding: 1.05rem 1.15rem 0.5rem;
  flex: 1;
}
.role-avatar {
  width: 40px;
  height: 40px;
  border-radius: 11px;
  font-weight: 700;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.role-avatar.sm {
  width: 32px;
  height: 32px;
  font-size: 0.72rem;
  border-radius: 9px;
}
.role-name {
  font-size: 0.96rem;
  font-weight: 700;
  color: #0f172a;
}
.role-id-tag {
  font-size: 0.72rem;
  color: #94a3b8;
}
.icon-actions {
  display: inline-flex;
  gap: 4px;
  flex-shrink: 0;
}
.icon-btn {
  width: 28px;
  height: 28px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #64748b;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.74rem;
  transition: all 0.15s ease;
}
.icon-btn:hover {
  background: #f1f5f9;
  color: #0f172a;
}
.icon-btn.danger:hover {
  background: #fef2f2;
  border-color: #fecaca;
  color: #dc2626;
}
.role-desc {
  font-size: 0.82rem;
  color: #475569;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.35rem;
}

/* Stat Chips */
.stat-chip {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.55rem 0.7rem;
  border: 1px solid #e2e8f0;
  border-radius: 11px;
  background: #f8fafc;
  transition: all 0.15s ease;
}
.stat-chip:hover {
  background: #fff;
  border-color: #93c5fd;
  box-shadow: 0 2px 6px rgba(37, 99, 235, 0.08);
}
.stat-chip-icon {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.78rem;
  flex-shrink: 0;
}
.stat-chip-num {
  font-size: 0.98rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.1;
}
.stat-chip-lbl {
  font-size: 0.7rem;
  color: #64748b;
}

/* Card Footer */
.role-card-footer {
  display: flex;
  align-items: center;
  border-top: 1px solid #f1f5f9;
  background: #fafbfc;
}
.footer-action {
  flex: 1;
  border: 0;
  background: transparent;
  padding: 0.62rem 0.5rem;
  font-size: 0.78rem;
  font-weight: 600;
  color: #334155;
  transition: all 0.15s ease;
}
.footer-action:hover {
  background: #eff6ff;
  color: #1d4ed8;
}
.footer-divider {
  width: 1px;
  height: 22px;
  background: #e2e8f0;
}

/* Table View */
.modern-table thead th {
  background: #f8fafc;
  color: #64748b;
  font-size: 0.73rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border-bottom: 1px solid #e2e8f0;
  padding: 0.75rem 1rem;
}
.modern-table tbody td {
  padding: 0.75rem 1rem;
  border-color: #f1f5f9;
}
.btn-xs {
  padding: 0.2rem 0.5rem;
  font-size: 0.75rem;
}
.btn-primary-soft {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #dbeafe;
}
.btn-info-soft {
  background: #ecfeff;
  color: #0e7490;
  border: 1px solid #cffafe;
}

/* States */
.state-box {
  background: #fff;
  border: 1px dashed #cbd5e1;
  border-radius: 16px;
  padding: 3.5rem 1.5rem;
  text-align: center;
}
.empty-circle {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: #f1f5f9;
  color: #94a3b8;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.35rem;
}

/* Custom Modals */
.custom-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(2px);
  z-index: 1055;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.custom-modal-dialog {
  width: 100%;
  max-width: 520px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.22);
  overflow: hidden;
  animation: popIn 0.16s ease-out;
}
.custom-modal-dialog.sm {
  max-width: 440px;
}
.custom-modal-dialog.lg {
  max-width: 760px;
}
.custom-modal-dialog.overflow-visible-modal {
  overflow: visible;
}
@keyframes popIn {
  from { opacity: 0; transform: scale(0.96) translateY(6px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
.custom-modal-header {
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}
.custom-modal-body {
  padding: 1.15rem 1.25rem;
}
.custom-modal-footer {
  padding: 0.85rem 1.25rem;
  background: #f8fafc;
  border-top: 1px solid #f1f5f9;
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
.modal-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
  flex-shrink: 0;
}
.user-mini-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 0.7rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
</style>
