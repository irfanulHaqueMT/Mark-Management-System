/**
 * Student Mark Management System with PDF Generator
 * Pure Vanilla JavaScript + Browser Local Storage + jsPDF / jsPDF-AutoTable
 */

(() => {
  'use strict';

  const STORAGE_KEY = 'student_mark_mgmt_system_v1';
  const DEFAULT_LOGO_PATH = 'assets/logo.png';
  const MAX_LOGO_BYTES = 2 * 1024 * 1024;

  const DEFAULT_GRADE_SCALE = [
    { grade: 'A+', min: 90 },
    { grade: 'A', min: 80 },
    { grade: 'B+', min: 70 },
    { grade: 'B', min: 60 },
    { grade: 'C', min: 50 },
    { grade: 'D', min: 40 }
  ];

  const DEFAULT_CLASSES = Array.from({ length: 12 }, (_, idx) => ({
    id: `cls-${idx + 1}`,
    name: `Class ${idx + 1}`,
    order: idx + 1,
    subjects: []
  }));

  function createDefaultSettings() {
    return {
      schoolName: 'AL MADRASATHUL ISLAHIYYA EDAVANNA',
      schoolAddress: '',
      schoolContact: '',
      principalName: '',
      defaultAcademicYear: getDefaultAcademicYear(),
      schoolLogo: '',
      grading: {
        passMark: 40,
        minSubjectMark: 40,
        enforceSubjectPass: true,
        gradeScale: DEFAULT_GRADE_SCALE.map((g) => ({ ...g }))
      }
    };
  }

  // Application State
  let appData = {
    settings: createDefaultSettings(),
    classes: DEFAULT_CLASSES.map((c) => ({ ...c })),
    students: []
  };

  // UI Navigation / Transient State
  const uiState = {
    currentView: 'dashboard',
    previousViewBeforeResult: 'class-marksheet',
    selectedClassId: null,
    selectedStudentId: null,
    editingStudentId: null,
    formSubjects: [],
    configSubjectsClassId: null,
    templateSubjects: [],
    confirmCallback: null,
    pendingLogoDataUrl: null
  };

  // Cached DOM references
  const dom = {
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    sidebarCloseBtn: document.getElementById('sidebar-close-btn'),
    mobileNavToggle: document.getElementById('mobile-nav-toggle'),
    sidebarSchoolLogo: document.getElementById('sidebar-school-logo'),
    sidebarSchoolName: document.getElementById('sidebar-school-name'),
    sidebarRecordSummary: document.getElementById('sidebar-record-summary'),
    topbarTitle: document.getElementById('topbar-title'),
    topbarSubtitle: document.getElementById('topbar-subtitle'),
    topbarYearPill: document.getElementById('topbar-year-pill'),
    topbarAddBtn: document.getElementById('topbar-add-btn'),
    toastContainer: document.getElementById('toast-container'),

    // Views
    views: {
      dashboard: document.getElementById('view-dashboard'),
      'add-student': document.getElementById('view-add-student'),
      'manage-classes': document.getElementById('view-manage-classes'),
      'class-marksheet': document.getElementById('view-class-marksheet'),
      'student-result': document.getElementById('view-student-result'),
      'student-records': document.getElementById('view-student-records'),
      settings: document.getElementById('view-settings'),
      backup: document.getElementById('view-backup')
    },

    // Dashboard
    dashTotalStudents: document.getElementById('dash-total-students'),
    dashTotalClasses: document.getElementById('dash-total-classes'),
    dashTotalSubjects: document.getElementById('dash-total-subjects'),
    dashPassRate: document.getElementById('dash-pass-rate'),
    dashClassCounts: document.getElementById('dash-class-counts'),
    dashRecentStudents: document.getElementById('dash-recent-students'),
    toggleGuideBtn: document.getElementById('toggle-guide-btn'),
    dashGuideBody: document.getElementById('dash-guide-body'),

    // Add/Edit Student Form
    editModeBanner: document.getElementById('edit-mode-banner'),
    editModeStudentLabel: document.getElementById('edit-mode-student-label'),
    cancelEditBtn: document.getElementById('cancel-edit-btn'),
    formValidationBanner: document.getElementById('form-validation-banner'),
    formValidationList: document.getElementById('form-validation-list'),
    dismissFormBannerBtn: document.getElementById('dismiss-form-banner-btn'),
    studentForm: document.getElementById('student-form'),
    stuName: document.getElementById('stu-name'),
    stuReg: document.getElementById('stu-reg'),
    stuClass: document.getElementById('stu-class'),
    stuDivision: document.getElementById('stu-division'),
    stuYear: document.getElementById('stu-year'),
    stuExamName: document.getElementById('stu-exam-name'),
    formSubjectCount: document.getElementById('form-subject-count'),
    formConfigClassSubjectsBtn: document.getElementById('form-config-class-subjects-btn'),
    classSubjectsHint: document.getElementById('class-subjects-hint'),
    addSubjectRowBtn: document.getElementById('add-subject-row-btn'),
    formSubjectsContainer: document.getElementById('form-subjects-container'),
    calcTotalMax: document.getElementById('calc-total-max'),
    calcTotalObt: document.getElementById('calc-total-obt'),
    calcPercentage: document.getElementById('calc-percentage'),
    calcGrade: document.getElementById('calc-grade'),
    calcResult: document.getElementById('calc-result'),
    resetStudentFormBtn: document.getElementById('reset-student-form-btn'),
    saveStudentBtn: document.getElementById('save-student-btn'),

    // Manage Classes
    openAddClassBtn: document.getElementById('open-add-class-btn'),
    classesGrid: document.getElementById('classes-grid'),

    // Class Marksheet
    backToClassesBtn: document.getElementById('back-to-classes-btn'),
    sheetClassHeading: document.getElementById('sheet-class-heading'),
    sheetClassSubheading: document.getElementById('sheet-class-subheading'),
    sheetConfigSubjectsBtn: document.getElementById('sheet-config-subjects-btn'),
    sheetAddStudentBtn: document.getElementById('sheet-add-student-btn'),
    downloadClassPdfBtn: document.getElementById('download-class-pdf-btn'),
    filterDivision: document.getElementById('filter-division'),
    filterYear: document.getElementById('filter-year'),
    filterExam: document.getElementById('filter-exam'),
    filterResult: document.getElementById('filter-result'),
    filterSearch: document.getElementById('filter-search'),
    spreadsheetContextLabel: document.getElementById('spreadsheet-context-label'),
    spreadsheetCountLabel: document.getElementById('spreadsheet-count-label'),
    spreadsheetThead: document.getElementById('spreadsheet-thead'),
    spreadsheetTbody: document.getElementById('spreadsheet-tbody'),
    spreadsheetEmpty: document.getElementById('spreadsheet-empty'),

    // Individual Student Result
    resultBackBtn: document.getElementById('result-back-btn'),
    resultEditBtn: document.getElementById('result-edit-btn'),
    resultDeleteBtn: document.getElementById('result-delete-btn'),
    resultPrintBtn: document.getElementById('result-print-btn'),
    resultPdfBtn: document.getElementById('result-pdf-btn'),
    repLogoWrap: document.getElementById('rep-logo-wrap'),
    repLogoImg: document.getElementById('rep-logo-img'),
    repSchoolName: document.getElementById('rep-school-name'),
    repSchoolAddress: document.getElementById('rep-school-address'),
    repSchoolContact: document.getElementById('rep-school-contact'),
    repStuName: document.getElementById('rep-stu-name'),
    repStuReg: document.getElementById('rep-stu-reg'),
    repStuClass: document.getElementById('rep-stu-class'),
    repStuDivision: document.getElementById('rep-stu-division'),
    repStuYear: document.getElementById('rep-stu-year'),
    repStuExam: document.getElementById('rep-stu-exam'),
    repMarksTbody: document.getElementById('rep-marks-tbody'),
    repTableExamMax: document.getElementById('rep-table-exam-max'),
    repTableExamObt: document.getElementById('rep-table-exam-obt'),
    repTableCeMax: document.getElementById('rep-table-ce-max'),
    repTableCeObt: document.getElementById('rep-table-ce-obt'),
    repTableTotal: document.getElementById('rep-table-total'),
    repTablePct: document.getElementById('rep-table-pct'),
    repTableStatus: document.getElementById('rep-table-status'),
    repSumMax: document.getElementById('rep-sum-max'),
    repSumObt: document.getElementById('rep-sum-obt'),
    repSumPct: document.getElementById('rep-sum-pct'),
    repSumGrade: document.getElementById('rep-sum-grade'),
    repSumResult: document.getElementById('rep-sum-result'),
    repExamDate: document.getElementById('rep-exam-date'),
    repPrincipalName: document.getElementById('rep-principal-name'),

    // Student Records
    recSearch: document.getElementById('rec-search'),
    recFilterClass: document.getElementById('rec-filter-class'),
    recFilterDivision: document.getElementById('rec-filter-division'),
    recFilterResult: document.getElementById('rec-filter-result'),
    recordsCountLabel: document.getElementById('records-count-label'),
    recordsTbody: document.getElementById('records-tbody'),
    recordsEmpty: document.getElementById('records-empty'),

    // Settings
    settingsForm: document.getElementById('settings-form'),
    setSchoolName: document.getElementById('set-school-name'),
    setSchoolAddress: document.getElementById('set-school-address'),
    setSchoolContact: document.getElementById('set-school-contact'),
    setPrincipalName: document.getElementById('set-principal-name'),
    setAcademicYear: document.getElementById('set-academic-year'),
    setLogoInput: document.getElementById('set-logo-input'),
    setLogoPreview: document.getElementById('set-logo-preview'),
    setResetLogoBtn: document.getElementById('set-reset-logo-btn'),
    setRemoveLogoBtn: document.getElementById('set-remove-logo-btn'),
    setPassMark: document.getElementById('set-pass-mark'),
    setMinSubjectMark: document.getElementById('set-min-subject-mark'),
    setEnforceSubjectPass: document.getElementById('set-enforce-subject-pass'),
    settingsGradingTbody: document.getElementById('settings-grading-tbody'),
    restoreDefaultGradingBtn: document.getElementById('restore-default-grading-btn'),
    errSettingsGrading: document.getElementById('err-settings-grading'),

    // Backup & Restore
    backupStatsCopy: document.getElementById('backup-stats-copy'),
    exportBackupBtn: document.getElementById('export-backup-btn'),
    importBackupFile: document.getElementById('import-backup-file'),
    importModeSelect: document.getElementById('import-mode-select'),
    importBackupBtn: document.getElementById('import-backup-btn'),
    loadDemoDataBtn: document.getElementById('load-demo-data-btn'),
    clearAllStudentsBtn: document.getElementById('clear-all-students-btn'),

    // Modals
    addClassModal: document.getElementById('add-class-modal'),
    addClassForm: document.getElementById('add-class-form'),
    newClassNameInput: document.getElementById('new-class-name'),
    errNewClassName: document.getElementById('err-new-class-name'),
    classSubjectsModal: document.getElementById('class-subjects-modal'),
    classSubjectsModalTitle: document.getElementById('class-subjects-modal-title'),
    classSubjectsModalCount: document.getElementById('class-subjects-modal-count'),
    classSubjectsForm: document.getElementById('class-subjects-form'),
    addTemplateSubjectBtn: document.getElementById('add-template-subject-btn'),
    classSubjectsList: document.getElementById('class-subjects-list'),
    errClassSubjects: document.getElementById('err-class-subjects'),
    confirmModal: document.getElementById('confirm-modal'),
    confirmTitle: document.getElementById('confirm-title'),
    confirmMessage: document.getElementById('confirm-message'),
    confirmOkBtn: document.getElementById('confirm-ok-btn')
  };

  /* ========================================================================
     1. Initialization & Local Storage Management
     ======================================================================== */

  function init() {
    loadState();
    bindEvents();
    syncShellBranding();
    resetStudentFormFields(true);
    navigateTo('dashboard');
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        saveState();
        return;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid storage payload');
      }

      const defaults = createDefaultSettings();
      const s = parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {};
      const g = s.grading && typeof s.grading === 'object' ? s.grading : {};

      const validScale =
        Array.isArray(g.gradeScale) &&
        g.gradeScale.length === DEFAULT_GRADE_SCALE.length &&
        g.gradeScale.every((t) => t && typeof t.grade === 'string' && typeof t.min === 'number')
          ? g.gradeScale.map((t) => ({ grade: t.grade, min: t.min }))
          : defaults.grading.gradeScale;

      const rawSchoolName = typeof s.schoolName === 'string' && s.schoolName.trim() ? s.schoolName.trim() : defaults.schoolName;
      const migratedSchoolName =
        rawSchoolName === "St. Xavier's Academy" ? defaults.schoolName : rawSchoolName;
      const rawAddress = typeof s.schoolAddress === 'string' ? s.schoolAddress : defaults.schoolAddress;
      const migratedAddress = rawAddress === '42 Academic Avenue, Bengaluru - 560001' ? '' : rawAddress;
      const rawContact = typeof s.schoolContact === 'string' ? s.schoolContact : defaults.schoolContact;
      const migratedContact = rawContact === '+91 80 2345 6789 | office@stxaviers.edu' ? '' : rawContact;
      const rawPrincipal = typeof s.principalName === 'string' ? s.principalName : defaults.principalName;
      const migratedPrincipal = rawPrincipal === 'Dr. Evelyn Nair' ? '' : rawPrincipal;

      appData.settings = {
        schoolName: migratedSchoolName,
        schoolAddress: migratedAddress,
        schoolContact: migratedContact,
        principalName: migratedPrincipal,
        defaultAcademicYear:
          typeof s.defaultAcademicYear === 'string' && s.defaultAcademicYear.trim()
            ? s.defaultAcademicYear
            : defaults.defaultAcademicYear,
        schoolLogo: typeof s.schoolLogo === 'string' ? s.schoolLogo : defaults.schoolLogo,
        grading: {
          passMark: typeof g.passMark === 'number' && g.passMark >= 1 && g.passMark <= 100 ? g.passMark : 40,
          minSubjectMark:
            typeof g.minSubjectMark === 'number' && g.minSubjectMark >= 0 && g.minSubjectMark <= 100
              ? g.minSubjectMark
              : 40,
          enforceSubjectPass: typeof g.enforceSubjectPass === 'boolean' ? g.enforceSubjectPass : true,
          gradeScale: validScale
        }
      };

      if (Array.isArray(parsed.classes) && parsed.classes.length > 0) {
        appData.classes = parsed.classes
          .filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string' && c.name.trim())
          .map((c, idx) => ({
            id: c.id,
            name: c.name.trim(),
            order: typeof c.order === 'number' ? c.order : idx + 1,
            subjects: normalizeClassSubjects(c.subjects)
          }));
      }

      if (Array.isArray(parsed.students)) {
        appData.students = parsed.students
          .map((stu) => normalizeAndRecalculateStudent(stu))
          .filter(Boolean);
      } else {
        appData.students = [];
      }
    } catch (err) {
      console.warn('Corrupted or unreadable Local Storage detected; recovering safely:', err);
      appData = {
        settings: createDefaultSettings(),
        classes: DEFAULT_CLASSES.map((c) => ({ ...c })),
        students: []
      };
      saveState();
      showToast('Recovered from invalid Local Storage state.', 'error');
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
      syncShellBranding();
      return true;
    } catch (err) {
      console.error('Failed to save to Local Storage:', err);
      showToast('Could not save data to Local Storage (quota may be full).', 'error');
      return false;
    }
  }

  function syncShellBranding() {
    const { schoolName, schoolLogo, defaultAcademicYear } = appData.settings;
    dom.sidebarSchoolName.textContent = schoolName || 'School Name';
    dom.topbarYearPill.textContent = `AY ${defaultAcademicYear || getDefaultAcademicYear()}`;
    dom.sidebarRecordSummary.textContent = `${appData.students.length} student record${
      appData.students.length === 1 ? '' : 's'
    }`;

    const logoWrap = dom.sidebarSchoolLogo.parentElement;
    if (schoolLogo) {
      dom.sidebarSchoolLogo.src = schoolLogo;
      dom.sidebarSchoolLogo.classList.remove('hidden');
      if (logoWrap) logoWrap.classList.remove('hidden');
    } else {
      dom.sidebarSchoolLogo.removeAttribute('src');
      dom.sidebarSchoolLogo.classList.add('hidden');
      if (logoWrap) logoWrap.classList.add('hidden');
    }
  }

  /* ========================================================================
     2. Event Binding & Navigation
     ======================================================================== */

  function bindEvents() {
    // Sidebar navigation
    document.querySelectorAll('.nav-item[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.nav;
        if (target === 'add-student' && uiState.editingStudentId) {
          cancelEditMode(false);
        }
        navigateTo(target);
        closeMobileSidebar();
      });
    });

    // Quick jump buttons
    document.querySelectorAll('[data-nav-jump]').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.navJump));
    });

    dom.topbarAddBtn.addEventListener('click', () => {
      cancelEditMode(false);
      navigateTo('add-student');
    });

    dom.mobileNavToggle.addEventListener('click', openMobileSidebar);
    dom.sidebarCloseBtn.addEventListener('click', closeMobileSidebar);
    dom.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    // Dashboard event delegation (click class or recent student)
    dom.dashClassCounts.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-class-id]');
      if (btn) openClassMarksheet(btn.dataset.classId);
    });

    dom.dashRecentStudents.addEventListener('click', (e) => {
      const stuBtn = e.target.closest('[data-view-student]');
      if (stuBtn) {
        openStudentResult(stuBtn.dataset.viewStudent, 'dashboard');
        return;
      }
      const pdfBtn = e.target.closest('[data-pdf-student]');
      if (pdfBtn) {
        const student = findStudentById(pdfBtn.dataset.pdfStudent);
        if (student) downloadIndividualPdf(student);
      }
    });

    if (dom.toggleGuideBtn && dom.dashGuideBody) {
      dom.toggleGuideBtn.addEventListener('click', () => {
        const isHidden = dom.dashGuideBody.classList.toggle('hidden');
        dom.toggleGuideBtn.textContent = isHidden ? 'Show' : 'Hide';
        dom.toggleGuideBtn.setAttribute('aria-expanded', String(!isHidden));
      });
    }

    // Add / Edit Student Form
    dom.addSubjectRowBtn.addEventListener('click', () => {
      uiState.formSubjects.push(createFormSubject());
      renderFormSubjects();
      recalculateFormLivePreview();
      const last = dom.formSubjectsContainer.querySelector('.subject-row:last-child .sub-name-input');
      if (last) last.focus();
    });

    dom.formSubjectsContainer.addEventListener('input', handleFormSubjectInput);
    dom.formSubjectsContainer.addEventListener('change', handleFormSubjectInput);
    dom.formSubjectsContainer.addEventListener('click', handleFormSubjectClick);

    const studentFieldEls = [
      { el: dom.stuName, errId: 'err-stu-name' },
      { el: dom.stuReg, errId: 'err-stu-reg' },
      { el: dom.stuClass, errId: 'err-stu-class' },
      { el: dom.stuDivision, errId: 'err-stu-division' },
      { el: dom.stuYear, errId: 'err-stu-year' },
      { el: dom.stuExamName, errId: 'err-stu-exam-name' }
    ];
    studentFieldEls.forEach(({ el, errId }) => {
      const ev = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(ev, () => clearFieldError(el, errId));
    });

    dom.stuClass.addEventListener('change', () => {
      const classId = dom.stuClass.value;
      if (!uiState.editingStudentId) {
        applyClassSubjectsToForm(classId, true);
      } else {
        updateFormClassSubjectsControls(classId);
      }
    });

    dom.formConfigClassSubjectsBtn.addEventListener('click', () => {
      if (dom.stuClass.value) {
        openClassSubjectsModal(dom.stuClass.value);
      }
    });

    dom.studentForm.addEventListener('submit', handleStudentFormSubmit);
    dom.resetStudentFormBtn.addEventListener('click', () => {
      openConfirmModal(
        'Reset Student Form',
        'Clear all entered fields and subject marks in this form?',
        () => resetStudentFormFields(true)
      );
    });
    dom.cancelEditBtn.addEventListener('click', () => cancelEditMode(true));
    dom.dismissFormBannerBtn.addEventListener('click', () => dom.formValidationBanner.classList.add('hidden'));

    // Manage Classes
    dom.openAddClassBtn.addEventListener('click', () => {
      dom.newClassNameInput.value = '';
      clearFieldError(dom.newClassNameInput, 'err-new-class-name');
      openModal('add-class-modal');
      dom.newClassNameInput.focus();
    });

    dom.addClassForm.addEventListener('submit', handleAddClassSubmit);

    dom.classesGrid.addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-open-class]');
      if (openBtn) {
        openClassMarksheet(openBtn.dataset.openClass);
        return;
      }
      const subBtn = e.target.closest('[data-config-subjects]');
      if (subBtn) {
        openClassSubjectsModal(subBtn.dataset.configSubjects);
        return;
      }
      const delBtn = e.target.closest('[data-delete-class]');
      if (delBtn) {
        confirmDeleteClass(delBtn.dataset.deleteClass);
      }
    });

    // Class Subjects Template Modal
    dom.addTemplateSubjectBtn.addEventListener('click', () => {
      uiState.templateSubjects.push(createTemplateSubject());
      renderTemplateSubjectRows();
      const last = dom.classSubjectsList.querySelector('.template-subject-row:last-child .tpl-name-input');
      if (last) last.focus();
    });
    dom.classSubjectsList.addEventListener('input', handleTemplateSubjectInput);
    dom.classSubjectsList.addEventListener('click', handleTemplateSubjectClick);
    dom.classSubjectsForm.addEventListener('submit', handleSaveClassSubjects);

    // Class Marksheet
    dom.backToClassesBtn.addEventListener('click', () => navigateTo('manage-classes'));
    dom.sheetConfigSubjectsBtn.addEventListener('click', () => {
      if (uiState.selectedClassId) openClassSubjectsModal(uiState.selectedClassId);
    });
    dom.sheetAddStudentBtn.addEventListener('click', () => {
      cancelEditMode(false);
      navigateTo('add-student');
      if (uiState.selectedClassId) {
        dom.stuClass.value = uiState.selectedClassId;
        applyClassSubjectsToForm(uiState.selectedClassId, false);
      }
    });
    dom.downloadClassPdfBtn.addEventListener('click', downloadCurrentClassPdf);

    [dom.filterDivision, dom.filterYear, dom.filterExam, dom.filterResult].forEach((el) => {
      el.addEventListener('change', renderClassSpreadsheet);
    });
    dom.filterSearch.addEventListener('input', renderClassSpreadsheet);

    dom.spreadsheetTbody.addEventListener('click', (e) => {
      const viewBtn = e.target.closest('[data-view-student]');
      if (viewBtn) {
        openStudentResult(viewBtn.dataset.viewStudent, 'class-marksheet');
        return;
      }
      const editBtn = e.target.closest('[data-edit-student]');
      if (editBtn) {
        startEditStudent(editBtn.dataset.editStudent);
        return;
      }
      const pdfBtn = e.target.closest('[data-pdf-student]');
      if (pdfBtn) {
        const student = findStudentById(pdfBtn.dataset.pdfStudent);
        if (student) downloadIndividualPdf(student);
        return;
      }
      const delBtn = e.target.closest('[data-delete-student]');
      if (delBtn) {
        confirmDeleteStudent(delBtn.dataset.deleteStudent);
      }
    });

    // Individual Student Result Actions
    dom.resultBackBtn.addEventListener('click', () => {
      const dest = uiState.previousViewBeforeResult || 'class-marksheet';
      if (dest === 'class-marksheet' && uiState.selectedClassId) {
        openClassMarksheet(uiState.selectedClassId);
      } else {
        navigateTo(dest);
      }
    });

    dom.resultEditBtn.addEventListener('click', () => {
      if (uiState.selectedStudentId) startEditStudent(uiState.selectedStudentId);
    });

    dom.resultDeleteBtn.addEventListener('click', () => {
      if (uiState.selectedStudentId) confirmDeleteStudent(uiState.selectedStudentId);
    });

    dom.resultPrintBtn.addEventListener('click', () => window.print());
    dom.resultPdfBtn.addEventListener('click', () => {
      const student = findStudentById(uiState.selectedStudentId);
      if (student) downloadIndividualPdf(student);
    });

    // Student Records Global Directory
    [dom.recFilterClass, dom.recFilterDivision, dom.recFilterResult].forEach((el) => {
      el.addEventListener('change', renderStudentRecordsView);
    });
    dom.recSearch.addEventListener('input', renderStudentRecordsView);

    dom.recordsTbody.addEventListener('click', (e) => {
      const viewBtn = e.target.closest('[data-view-student]');
      if (viewBtn) {
        openStudentResult(viewBtn.dataset.viewStudent, 'student-records');
        return;
      }
      const editBtn = e.target.closest('[data-edit-student]');
      if (editBtn) {
        startEditStudent(editBtn.dataset.editStudent);
        return;
      }
      const pdfBtn = e.target.closest('[data-pdf-student]');
      if (pdfBtn) {
        const student = findStudentById(pdfBtn.dataset.pdfStudent);
        if (student) downloadIndividualPdf(student);
        return;
      }
      const delBtn = e.target.closest('[data-delete-student]');
      if (delBtn) {
        confirmDeleteStudent(delBtn.dataset.deleteStudent);
      }
    });

    // Settings
    dom.setLogoInput.addEventListener('change', handleSettingsLogoUpload);
    dom.setResetLogoBtn.addEventListener('click', () => {
      uiState.pendingLogoDataUrl = DEFAULT_LOGO_PATH;
      dom.setLogoPreview.src = DEFAULT_LOGO_PATH;
      dom.setLogoPreview.classList.remove('hidden');
      dom.setLogoInput.value = '';
    });
    dom.setRemoveLogoBtn.addEventListener('click', () => {
      uiState.pendingLogoDataUrl = '';
      dom.setLogoPreview.removeAttribute('src');
      dom.setLogoPreview.classList.add('hidden');
      dom.setLogoInput.value = '';
    });
    dom.restoreDefaultGradingBtn.addEventListener('click', () => {
      dom.setPassMark.value = '40';
      dom.setMinSubjectMark.value = '40';
      dom.setEnforceSubjectPass.checked = true;
      renderSettingsGradingRows(DEFAULT_GRADE_SCALE);
      dom.errSettingsGrading.textContent = '';
    });
    dom.settingsForm.addEventListener('submit', handleSettingsSave);

    // Backup & Restore
    dom.exportBackupBtn.addEventListener('click', exportJsonBackup);
    dom.importBackupBtn.addEventListener('click', handleImportBackupClick);
    dom.loadDemoDataBtn.addEventListener('click', handleLoadDemoData);
    dom.clearAllStudentsBtn.addEventListener('click', () => {
      if (appData.students.length === 0) {
        showToast('No student records to delete.');
        return;
      }
      openConfirmModal(
        'Delete All Student Records',
        `Permanently delete all ${appData.students.length} saved student records? Classes and school settings will remain.`,
        () => {
          appData.students = [];
          saveState();
          renderCurrentView();
          showToast('All student records deleted.');
        }
      );
    });

    // Modals
    dom.confirmOkBtn.addEventListener('click', () => {
      const cb = uiState.confirmCallback;
      closeModal('confirm-modal');
      if (typeof cb === 'function') cb();
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal(overlay.id);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay:not(.hidden)').forEach((m) => closeModal(m.id));
        closeMobileSidebar();
      }
    });
  }

  function navigateTo(viewKey) {
    uiState.currentView = viewKey;
    Object.entries(dom.views).forEach(([key, section]) => {
      section.classList.toggle('hidden', key !== viewKey);
    });

    // Update sidebar active highlight
    const activeNavKey =
      viewKey === 'class-marksheet'
        ? 'manage-classes'
        : viewKey === 'student-result'
          ? uiState.previousViewBeforeResult === 'student-records'
            ? 'student-records'
            : uiState.previousViewBeforeResult === 'dashboard'
              ? 'dashboard'
              : 'manage-classes'
          : viewKey;

    document.querySelectorAll('.nav-item[data-nav]').forEach((item) => {
      item.classList.toggle('active', item.dataset.nav === activeNavKey);
    });

    const meta = {
      dashboard: ['Dashboard', 'Overview of school classes, students, and recent results'],
      'add-student': [
        uiState.editingStudentId ? 'Edit Student Record' : 'Add Student',
        uiState.editingStudentId
          ? 'Update student details, subjects, and recalculate marks'
          : 'Enter student information and subject-wise marks'
      ],
      'manage-classes': ['Manage Classes', 'Browse classes, manage divisions, and open class marksheets'],
      'class-marksheet': ['Class Marksheet', 'Spreadsheet view of student marks with PDF export'],
      'student-result': ['Individual Student Result', 'Official academic report card and PDF export'],
      'student-records': ['Student Records', 'Search and manage all saved students across classes'],
      settings: ['Settings', 'Configure school profile, logo, grading scale, and pass rules'],
      backup: ['Backup & Restore', 'Export or restore complete JSON backups from Local Storage']
    };

    const [title, subtitle] = meta[viewKey] || ['Student Mark Management System', ''];
    dom.topbarTitle.textContent = title;
    dom.topbarSubtitle.textContent = subtitle;

    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function renderCurrentView() {
    switch (uiState.currentView) {
      case 'dashboard':
        renderDashboard();
        break;
      case 'add-student':
        populateClassSelect(dom.stuClass);
        break;
      case 'manage-classes':
        renderManageClasses();
        break;
      case 'class-marksheet':
        renderClassSpreadsheet();
        break;
      case 'student-result':
        renderIndividualResultView();
        break;
      case 'student-records':
        populateClassSelect(dom.recFilterClass, true);
        renderStudentRecordsView();
        break;
      case 'settings':
        renderSettingsView();
        break;
      case 'backup':
        renderBackupView();
        break;
      default:
        break;
    }
  }

  function openMobileSidebar() {
    dom.sidebar.classList.add('open');
    dom.sidebarBackdrop.classList.remove('hidden');
  }

  function closeMobileSidebar() {
    dom.sidebar.classList.remove('open');
    dom.sidebarBackdrop.classList.add('hidden');
  }

  /* ========================================================================
     3. Marks & Grade Calculation Engine
     ======================================================================== */

  function getGradeForPercentage(pct) {
    const sorted = [...appData.settings.grading.gradeScale].sort((a, b) => b.min - a.min);
    for (const tier of sorted) {
      if (pct >= tier.min) return tier.grade;
    }
    return 'F';
  }

  function evaluateSubjectsAndTotals(rawSubjects) {
    const grading = appData.settings.grading;
    let totalExamMax = 0;
    let totalExamObtained = 0;
    let totalCeMax = 0;
    let totalCeObtained = 0;
    let failedAnySubject = false;

    const evaluatedSubjects = rawSubjects.map((sub) => {
      const isAbsent = Boolean(sub.isAbsent);
      const maxMarks = Number(sub.maxMarks);
      const obtainedMarks = isAbsent ? 0 : Number(sub.obtainedMarks);
      const ceMaxRaw = String(sub.ceMaxMarks ?? '').trim();
      const ceObtRaw = String(sub.ceObtainedMarks ?? '').trim();
      const ceMaxMarks = ceMaxRaw === '' ? 0 : Number(ceMaxRaw);
      const ceObtainedMarks = ceObtRaw === '' ? 0 : Number(ceObtRaw);

      const subjectMax = round2(maxMarks + ceMaxMarks);
      const subjectObtained = round2(obtainedMarks + ceObtainedMarks);
      const pct = subjectMax > 0 ? round2((subjectObtained / subjectMax) * 100) : 0;
      const passed = !isAbsent && pct >= grading.minSubjectMark;
      if (isAbsent || !passed) failedAnySubject = true;

      totalExamMax += maxMarks;
      totalExamObtained += obtainedMarks;
      totalCeMax += ceMaxMarks;
      totalCeObtained += ceObtainedMarks;

      return {
        id: sub.id || uid('sub'),
        name: String(sub.name || '').trim(),
        maxMarks: round2(maxMarks),
        obtainedMarks: round2(obtainedMarks),
        ceMaxMarks: round2(ceMaxMarks),
        ceObtainedMarks: round2(ceObtainedMarks),
        subjectMaxMarks: subjectMax,
        subjectObtainedMarks: subjectObtained,
        isAbsent,
        percentage: pct,
        passed
      };
    });

    totalExamMax = round2(totalExamMax);
    totalExamObtained = round2(totalExamObtained);
    totalCeMax = round2(totalCeMax);
    totalCeObtained = round2(totalCeObtained);
    const totalMaxMarks = round2(totalExamMax + totalCeMax);
    const totalObtainedMarks = round2(totalExamObtained + totalCeObtained);
    const percentage = totalMaxMarks > 0 ? round2((totalObtainedMarks / totalMaxMarks) * 100) : 0;
    const grade = getGradeForPercentage(percentage);
    const passedOverall = percentage >= grading.passMark;
    const result = passedOverall && (!grading.enforceSubjectPass || !failedAnySubject) ? 'Pass' : 'Fail';

    return {
      subjects: evaluatedSubjects,
      totalExamMax,
      totalExamObtained,
      totalCeMax,
      totalCeObtained,
      totalMaxMarks,
      totalObtainedMarks,
      percentage,
      grade,
      result
    };
  }

  function normalizeAndRecalculateStudent(stu) {
    if (!stu || typeof stu !== 'object') return null;
    if (!stu.name || !stu.classId || !Array.isArray(stu.subjects) || stu.subjects.length === 0) {
      return null;
    }
    const validSubjects = stu.subjects.filter((s) => {
      if (!s || !String(s.name || '').trim()) return false;
      const maxNum = Number(s.maxMarks);
      if (Number.isNaN(maxNum) || maxNum <= 0) return false;
      const ceMaxNum = s.ceMaxMarks === undefined || s.ceMaxMarks === '' ? 0 : Number(s.ceMaxMarks);
      const ceObtNum = s.ceObtainedMarks === undefined || s.ceObtainedMarks === '' ? 0 : Number(s.ceObtainedMarks);
      if (Number.isNaN(ceMaxNum) || ceMaxNum < 0 || Number.isNaN(ceObtNum) || ceObtNum < 0 || ceObtNum > ceMaxNum) {
        return false;
      }
      if (s.isAbsent) return true;
      const obtNum = Number(s.obtainedMarks);
      return !Number.isNaN(obtNum) && obtNum >= 0 && obtNum <= maxNum;
    });
    if (validSubjects.length === 0) return null;

    const cls = appData.classes.find((c) => c.id === stu.classId);
    const className = cls ? cls.name : String(stu.className || stu.classId);
    const calc = evaluateSubjectsAndTotals(validSubjects);

    return {
      id: typeof stu.id === 'string' && stu.id ? stu.id : uid('stu'),
      name: String(stu.name).trim(),
      registerNumber: String(stu.registerNumber || '').trim(),
      classId: stu.classId,
      className,
      division: String(stu.division || '').trim().toUpperCase(),
      academicYear: String(stu.academicYear || appData.settings.defaultAcademicYear).trim(),
      examId: typeof stu.examId === 'string' && stu.examId ? stu.examId : buildExamId(stu.academicYear, stu.examName),
      examName: String(stu.examName || 'Final Examination').trim(),
      subjects: calc.subjects,
      totalExamMax: calc.totalExamMax,
      totalExamObtained: calc.totalExamObtained,
      totalCeMax: calc.totalCeMax,
      totalCeObtained: calc.totalCeObtained,
      totalMaxMarks: calc.totalMaxMarks,
      totalObtainedMarks: calc.totalObtainedMarks,
      percentage: calc.percentage,
      grade: calc.grade,
      result: calc.result,
      createdAt: stu.createdAt || new Date().toISOString(),
      updatedAt: stu.updatedAt || new Date().toISOString()
    };
  }

  function recalculateAllStoredStudents() {
    appData.students = appData.students.map((stu) => normalizeAndRecalculateStudent(stu)).filter(Boolean);
  }

  /* ========================================================================
     4. Dashboard Rendering
     ======================================================================== */

  function renderDashboard() {
    const totalStudents = appData.students.length;

    const uniqueSubjects = new Set();
    let passCount = 0;
    appData.students.forEach((stu) => {
      if (stu.result === 'Pass') passCount += 1;
      stu.subjects.forEach((s) => uniqueSubjects.add(s.name.trim().toLowerCase()));
    });

    const passRate = totalStudents > 0 ? Math.round((passCount / totalStudents) * 100) : 0;

    // Show only classes that have added students
    const sortedClasses = [...appData.classes].sort((a, b) => a.order - b.order);
    const activeClassEntries = sortedClasses
      .map((cls) => {
        const stuList = appData.students.filter((s) => s.classId === cls.id);
        return { cls, stuList };
      })
      .filter((entry) => entry.stuList.length > 0);

    dom.dashTotalStudents.textContent = String(totalStudents);
    dom.dashTotalClasses.textContent = String(activeClassEntries.length);
    dom.dashTotalSubjects.textContent = String(uniqueSubjects.size);
    dom.dashPassRate.textContent = `${passRate}%`;

    // Class-wise student details (only classes with added students)
    dom.dashClassCounts.innerHTML = '';
    const maxCount = Math.max(1, ...activeClassEntries.map((entry) => entry.stuList.length));

    if (activeClassEntries.length === 0) {
      dom.dashClassCounts.innerHTML =
        '<div class="empty-state">No students added yet. Add a student to see class details here.</div>';
    } else {
      activeClassEntries.forEach(({ cls, stuList }) => {
        const count = stuList.length;
        const pctWidth = Math.max(6, Math.round((count / maxCount) * 100));
        const divs = Array.from(new Set(stuList.map((s) => s.division).filter(Boolean))).sort();
        const clsSubjects = new Set();
        let clsPass = 0;
        stuList.forEach((s) => {
          if (s.result === 'Pass') clsPass += 1;
          s.subjects.forEach((sub) => clsSubjects.add(sub.name.trim().toLowerCase()));
        });
        const clsFail = count - clsPass;
        const divSummary = divs.length > 0 ? `Div: ${divs.join(', ')}` : 'No Division';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'class-count-item';
        btn.dataset.classId = cls.id;
        btn.innerHTML = `
          <div class="class-count-top">
            <strong>${escapeHtml(cls.name)}</strong>
            <span>${count} student${count === 1 ? '' : 's'}</span>
          </div>
          <div class="class-count-meta">
            <span>${escapeHtml(divSummary)}</span>
            <span>&bull; ${clsSubjects.size} subject${clsSubjects.size === 1 ? '' : 's'}</span>
            <span>&bull; Pass: ${clsPass} / Fail: ${clsFail}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${pctWidth}%"></div>
          </div>
        `;
        dom.dashClassCounts.appendChild(btn);
      });
    }

    // Recently Added Students
    dom.dashRecentStudents.innerHTML = '';
    const recent = [...appData.students]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 6);

    if (recent.length === 0) {
      dom.dashRecentStudents.innerHTML =
        '<div class="empty-state">No students added yet. Click <strong>+ Add Student</strong> to get started.</div>';
    } else {
      recent.forEach((stu) => {
        const row = document.createElement('div');
        row.className = 'recent-student-row';
        const divTag = stu.division ? ` (${escapeHtml(stu.division)})` : '';
        row.innerHTML = `
          <div class="recent-student-meta">
            <button type="button" class="recent-student-name" data-view-student="${escapeHtml(stu.id)}">
              ${escapeHtml(stu.name)}
            </button>
            <div class="recent-student-sub">
              ${escapeHtml(stu.className)}${divTag} &bull; ${escapeHtml(stu.examName)}
            </div>
          </div>
          <div class="recent-student-right">
            <span class="status-pill ${stu.result === 'Pass' ? 'status-pass' : 'status-fail'}">
              ${stu.percentage.toFixed(1)}% (${stu.grade})
            </span>
            <button type="button" class="btn btn-outline btn-xs" data-pdf-student="${escapeHtml(stu.id)}">
              PDF
            </button>
          </div>
        `;
        dom.dashRecentStudents.appendChild(row);
      });
    }
  }

  /* ========================================================================
     5. Add / Edit Student Form & Subject Management
     ======================================================================== */

  function createFormSubject(
    name = '',
    maxMarks = '',
    obtainedMarks = '',
    isAbsent = false,
    ceMaxMarks = '',
    ceObtainedMarks = ''
  ) {
    return {
      id: uid('fsub'),
      name,
      maxMarks,
      obtainedMarks,
      isAbsent: Boolean(isAbsent),
      ceMaxMarks,
      ceObtainedMarks
    };
  }

  function populateClassSelect(selectEl, includeAllOption = false) {
    const prevValue = selectEl.value;
    selectEl.innerHTML = '';
    const firstOpt = document.createElement('option');
    firstOpt.value = includeAllOption ? 'ALL' : '';
    firstOpt.textContent = includeAllOption ? 'All Classes' : 'Select Class';
    selectEl.appendChild(firstOpt);

    [...appData.classes]
      .sort((a, b) => a.order - b.order)
      .forEach((cls) => {
        const opt = document.createElement('option');
        opt.value = cls.id;
        opt.textContent = cls.name;
        selectEl.appendChild(opt);
      });

    if (prevValue && Array.from(selectEl.options).some((o) => o.value === prevValue)) {
      selectEl.value = prevValue;
    }
  }

  function resetStudentFormFields(clearEditing = true) {
    if (clearEditing) {
      uiState.editingStudentId = null;
      dom.editModeBanner.classList.add('hidden');
      dom.saveStudentBtn.textContent = 'Save Student';
    }

    populateClassSelect(dom.stuClass);
    dom.stuName.value = '';
    dom.stuReg.value = '';
    dom.stuClass.value = '';
    dom.stuDivision.value = '';
    dom.stuYear.value = appData.settings.defaultAcademicYear || getDefaultAcademicYear();
    dom.stuExamName.value = '';

    dom.formValidationBanner.classList.add('hidden');
    document.querySelectorAll('#student-form .input-invalid').forEach((el) => el.classList.remove('input-invalid'));
    document.querySelectorAll('#student-form .field-error').forEach((el) => {
      el.textContent = '';
    });

    uiState.formSubjects = [createFormSubject(), createFormSubject(), createFormSubject()];
    renderFormSubjects();
    recalculateFormLivePreview();
    updateFormClassSubjectsControls('');
  }

  function updateFormClassSubjectsControls(classId) {
    const cls = appData.classes.find((c) => c.id === classId);
    if (!cls) {
      dom.formConfigClassSubjectsBtn.classList.add('hidden');
      dom.classSubjectsHint.classList.add('hidden');
      dom.classSubjectsHint.textContent = '';
      return;
    }

    dom.formConfigClassSubjectsBtn.classList.remove('hidden');
    if (uiState.editingStudentId) {
      dom.classSubjectsHint.classList.add('hidden');
      return;
    }

    const presetCount = Array.isArray(cls.subjects) ? cls.subjects.length : 0;
    dom.classSubjectsHint.classList.remove('hidden');
    if (presetCount > 0) {
      dom.classSubjectsHint.textContent = `Auto-loaded ${presetCount} preset subject${
        presetCount === 1 ? '' : 's'
      } for ${cls.name}. Enter obtained marks below.`;
    } else {
      dom.classSubjectsHint.textContent = `No preset subjects saved for ${cls.name} yet. Click "Configure Class Subjects" above to save them once.`;
    }
  }

  function applyClassSubjectsToForm(classId, notifyToast = false) {
    const cls = appData.classes.find((c) => c.id === classId);
    updateFormClassSubjectsControls(classId);
    if (!cls || uiState.editingStudentId) return;

    const presets = Array.isArray(cls.subjects) ? cls.subjects : [];
    if (presets.length > 0) {
      uiState.formSubjects = presets.map((s) =>
        createFormSubject(
          s.name,
          String(s.maxMarks),
          '',
          false,
          s.ceMaxMarks > 0 ? String(s.ceMaxMarks) : '',
          ''
        )
      );
      renderFormSubjects();
      recalculateFormLivePreview();
      if (notifyToast) {
        showToast(`Loaded ${presets.length} subject${presets.length === 1 ? '' : 's'} for ${cls.name}.`, 'info');
      }
    } else {
      const hasAnyTypedMarks = uiState.formSubjects.some(
        (s) =>
          String(s.obtainedMarks ?? '').trim() !== '' ||
          String(s.ceObtainedMarks ?? '').trim() !== '' ||
          s.isAbsent
      );
      if (!hasAnyTypedMarks) {
        uiState.formSubjects = [createFormSubject(), createFormSubject(), createFormSubject()];
        renderFormSubjects();
        recalculateFormLivePreview();
      }
    }
  }

  function startEditStudent(studentId) {
    const stu = findStudentById(studentId);
    if (!stu) return;

    uiState.editingStudentId = stu.id;
    navigateTo('add-student');

    populateClassSelect(dom.stuClass);
    dom.editModeStudentLabel.textContent = stu.registerNumber ? `${stu.name} (${stu.registerNumber})` : stu.name;
    dom.editModeBanner.classList.remove('hidden');
    dom.saveStudentBtn.textContent = 'Update Student';

    dom.stuName.value = stu.name;
    dom.stuReg.value = stu.registerNumber || '';
    dom.stuClass.value = stu.classId;
    dom.stuDivision.value = stu.division || '';
    dom.stuYear.value = stu.academicYear;
    dom.stuExamName.value = stu.examName;

    uiState.formSubjects = stu.subjects.map((s) =>
      createFormSubject(
        s.name,
        String(s.maxMarks),
        s.isAbsent ? '' : String(s.obtainedMarks),
        Boolean(s.isAbsent),
        s.ceMaxMarks > 0 || s.ceObtainedMarks > 0 ? String(s.ceMaxMarks) : '',
        s.ceMaxMarks > 0 || s.ceObtainedMarks > 0 ? String(s.ceObtainedMarks) : ''
      )
    );
    renderFormSubjects();
    recalculateFormLivePreview();
    updateFormClassSubjectsControls(stu.classId);
  }

  function cancelEditMode(goBackToRecords = true) {
    const wasEditing = Boolean(uiState.editingStudentId);
    resetStudentFormFields(true);
    if (wasEditing && goBackToRecords) {
      if (uiState.selectedClassId) {
        openClassMarksheet(uiState.selectedClassId);
      } else {
        navigateTo('student-records');
      }
    }
  }

  function renderFormSubjects() {
    dom.formSubjectsContainer.innerHTML = '';
    dom.formSubjectCount.textContent = String(uiState.formSubjects.length);

    if (uiState.formSubjects.length === 0) {
      dom.formSubjectsContainer.innerHTML =
        '<div class="empty-state">No subjects added. Click <strong>+ Add Subject</strong> to add one.</div>';
      return;
    }

    uiState.formSubjects.forEach((sub, idx) => {
      const row = document.createElement('div');
      row.className = 'subject-row';
      row.dataset.rowId = sub.id;

      row.innerHTML = `
        <div class="subject-row-grid">
          <div class="subject-idx-wrap">
            <span class="subject-idx">${idx + 1}</span>
          </div>
          <div class="subject-name-cell">
            <label class="mobile-label">Subject Name</label>
            <input type="text" class="sub-name-input" placeholder="e.g., Mathematics" maxlength="80" value="${escapeHtml(sub.name)}" />
          </div>
          <div>
            <label class="mobile-label">Max Exam</label>
            <input type="number" class="sub-max-input" placeholder="80" min="1" step="any" value="${escapeHtml(String(sub.maxMarks))}" />
          </div>
          <div>
            <label class="mobile-label">Exam Obt.</label>
            <input type="number" class="sub-obt-input" placeholder="${sub.isAbsent ? 'AB' : '0'}" min="0" step="any" value="${sub.isAbsent ? '' : escapeHtml(String(sub.obtainedMarks))}" ${sub.isAbsent ? 'disabled' : ''} />
          </div>
          <div>
            <label class="mobile-label">Max CE</label>
            <input type="number" class="sub-ce-max-input" placeholder="20" min="0" step="any" value="${escapeHtml(String(sub.ceMaxMarks))}" />
          </div>
          <div>
            <label class="mobile-label">CE Obt.</label>
            <input type="number" class="sub-ce-obt-input" placeholder="0" min="0" step="any" value="${escapeHtml(String(sub.ceObtainedMarks))}" />
          </div>
          <div class="subject-absent-cell">
            <label class="mobile-label">Exam Absent</label>
            <label class="absent-toggle ${sub.isAbsent ? 'is-checked' : ''}" title="Mark student absent for Written/Exam (CE marks still apply, subject counts as Fail)">
              <input type="checkbox" class="sub-absent-input" ${sub.isAbsent ? 'checked' : ''} />
              <span>AB</span>
            </label>
          </div>
          <div>
            <label class="mobile-label">Status</label>
            <span class="status-pill status-neutral" data-role="sub-pct">—</span>
          </div>
          <div>
            <button type="button" class="btn-icon-remove" data-remove-sub="${escapeHtml(sub.id)}" title="Remove subject" aria-label="Remove subject ${idx + 1}">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </button>
          </div>
        </div>
        <div class="subject-row-err hidden" data-role="sub-err"></div>
      `;

      dom.formSubjectsContainer.appendChild(row);
      updateSubjectRowFeedback(row, sub, false);
    });
  }

  function handleFormSubjectInput(e) {
    const row = e.target.closest('.subject-row');
    if (!row) return;
    const sub = uiState.formSubjects.find((s) => s.id === row.dataset.rowId);
    if (!sub) return;

    if (e.target.classList.contains('sub-name-input')) sub.name = e.target.value;
    if (e.target.classList.contains('sub-max-input')) sub.maxMarks = e.target.value;
    if (e.target.classList.contains('sub-obt-input')) sub.obtainedMarks = e.target.value;
    if (e.target.classList.contains('sub-ce-max-input')) sub.ceMaxMarks = e.target.value;
    if (e.target.classList.contains('sub-ce-obt-input')) sub.ceObtainedMarks = e.target.value;
    if (e.target.classList.contains('sub-absent-input')) {
      sub.isAbsent = e.target.checked;
      const obtInput = row.querySelector('.sub-obt-input');
      const toggleWrap = row.querySelector('.absent-toggle');
      if (sub.isAbsent) {
        sub.obtainedMarks = '';
        obtInput.value = '';
        obtInput.placeholder = 'AB';
        obtInput.disabled = true;
        obtInput.classList.remove('input-invalid');
      } else {
        obtInput.disabled = false;
        obtInput.placeholder = '0';
      }
      if (toggleWrap) toggleWrap.classList.toggle('is-checked', sub.isAbsent);
    }

    // Refresh all rows so duplicate subject errors update live across rows
    refreshAllFormSubjectFeedback();
    recalculateFormLivePreview();
  }

  function handleFormSubjectClick(e) {
    const removeBtn = e.target.closest('[data-remove-sub]');
    if (!removeBtn) return;
    const id = removeBtn.dataset.removeSub;
    uiState.formSubjects = uiState.formSubjects.filter((s) => s.id !== id);
    renderFormSubjects();
    recalculateFormLivePreview();
  }

  function getDuplicateSubjectSet() {
    const counts = new Map();
    uiState.formSubjects.forEach((s) => {
      const key = String(s.name || '').trim().toLowerCase();
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    });
    const dupes = new Set();
    counts.forEach((count, key) => {
      if (count > 1) dupes.add(key);
    });
    return dupes;
  }

  function validateSingleFormSubject(sub, duplicateKeys) {
    const errors = [];
    const isAbsent = Boolean(sub.isAbsent);
    const nameTrim = String(sub.name || '').trim();
    const maxRaw = String(sub.maxMarks ?? '').trim();
    const obtRaw = String(sub.obtainedMarks ?? '').trim();
    const ceMaxRaw = String(sub.ceMaxMarks ?? '').trim();
    const ceObtRaw = String(sub.ceObtainedMarks ?? '').trim();

    const maxNum = maxRaw === '' ? NaN : Number(maxRaw);
    const obtNum = isAbsent ? 0 : obtRaw === '' ? NaN : Number(obtRaw);
    const ceMaxNum = ceMaxRaw === '' ? 0 : Number(ceMaxRaw);
    const ceObtNum = ceObtRaw === '' ? (ceMaxRaw !== '' && ceMaxNum > 0 ? NaN : 0) : Number(ceObtRaw);

    const nameMissing = !nameTrim;
    const isDuplicate = Boolean(nameTrim && duplicateKeys.has(nameTrim.toLowerCase()));
    const maxInvalid = maxRaw === '' || Number.isNaN(maxNum) || maxNum <= 0;
    const obtMissing = !isAbsent && (obtRaw === '' || Number.isNaN(obtNum));
    const obtNegative = !isAbsent && !obtMissing && obtNum < 0;
    const obtExceeds = !isAbsent && !obtMissing && !maxInvalid && obtNum > maxNum;

    const ceMaxInvalid = ceMaxRaw !== '' && (Number.isNaN(ceMaxNum) || ceMaxNum < 0);
    const ceObtMissing = !ceMaxInvalid && ceMaxNum > 0 && ceObtRaw === '';
    const ceObtNegative = ceObtRaw !== '' && (Number.isNaN(ceObtNum) || ceObtNum < 0);
    const ceObtExceeds = !ceMaxInvalid && !ceObtNegative && !Number.isNaN(ceObtNum) && ceObtNum > ceMaxNum;

    if (nameMissing) errors.push('Subject name is required.');
    if (isDuplicate) errors.push(`Duplicate subject "${nameTrim}".`);
    if (maxRaw === '' || Number.isNaN(maxNum)) errors.push('Max Exam marks required.');
    else if (maxNum <= 0) errors.push('Max Exam marks must be > 0.');
    if (!isAbsent) {
      if (obtMissing) errors.push('Exam obtained marks required.');
      else if (obtNegative) errors.push('Negative exam marks not allowed.');
      else if (obtExceeds) errors.push(`Exam marks (${obtNum}) cannot exceed Max Exam (${maxNum}).`);
    }
    if (ceMaxInvalid) errors.push('Max CE marks cannot be negative.');
    if (ceObtMissing) errors.push('Enter CE marks obtained (or set Max CE to 0).');
    else if (ceObtNegative) errors.push('Negative CE marks not allowed.');
    else if (ceObtExceeds) errors.push(`CE marks (${ceObtNum}) cannot exceed Max CE (${ceMaxNum}).`);

    return {
      isValid: errors.length === 0,
      errors,
      isAbsent,
      nameInvalid: nameMissing || isDuplicate,
      maxInvalid,
      obtInvalid: obtMissing || obtNegative || obtExceeds,
      ceMaxInvalid,
      ceObtInvalid: ceObtMissing || ceObtNegative || ceObtExceeds,
      hasNumericPair:
        !maxInvalid &&
        !ceMaxInvalid &&
        !ceObtNegative &&
        !ceObtExceeds &&
        (isAbsent || (!obtMissing && !obtNegative && !obtExceeds)),
      maxNum,
      obtNum,
      ceMaxNum: ceMaxInvalid ? 0 : ceMaxNum,
      ceObtNum: Number.isNaN(ceObtNum) ? 0 : ceObtNum
    };
  }

  function refreshAllFormSubjectFeedback() {
    const dupes = getDuplicateSubjectSet();
    dom.formSubjectsContainer.querySelectorAll('.subject-row').forEach((row) => {
      const sub = uiState.formSubjects.find((s) => s.id === row.dataset.rowId);
      if (sub) updateSubjectRowFeedback(row, sub, true, dupes);
    });
  }

  function updateSubjectRowFeedback(row, sub, showLiveChecks, duplicateKeys = getDuplicateSubjectSet()) {
    const nameInput = row.querySelector('.sub-name-input');
    const maxInput = row.querySelector('.sub-max-input');
    const obtInput = row.querySelector('.sub-obt-input');
    const ceMaxInput = row.querySelector('.sub-ce-max-input');
    const ceObtInput = row.querySelector('.sub-ce-obt-input');
    const pctBadge = row.querySelector('[data-role="sub-pct"]');
    const errBox = row.querySelector('[data-role="sub-err"]');

    const check = validateSingleFormSubject(sub, duplicateKeys);
    const grading = appData.settings.grading;

    pctBadge.classList.remove('status-pass', 'status-fail', 'status-neutral');
    if (check.isAbsent) {
      pctBadge.textContent = 'AB • Fail';
      pctBadge.classList.add('status-fail');
    } else if (check.hasNumericPair) {
      const subMax = check.maxNum + check.ceMaxNum;
      const subObt = check.obtNum + check.ceObtNum;
      const pct = subMax > 0 ? (subObt / subMax) * 100 : 0;
      const subPass = !grading.enforceSubjectPass || pct >= grading.minSubjectMark;
      pctBadge.textContent = `${pct.toFixed(1)}%`;
      pctBadge.classList.add(subPass ? 'status-pass' : 'status-fail');
    } else {
      pctBadge.textContent = '—';
      pctBadge.classList.add('status-neutral');
    }

    if (!showLiveChecks) return;

    const liveMsgs = [];
    const nameTrim = String(sub.name || '').trim();
    const maxRaw = String(sub.maxMarks ?? '').trim();
    const obtRaw = String(sub.obtainedMarks ?? '').trim();
    const ceMaxRaw = String(sub.ceMaxMarks ?? '').trim();
    const ceObtRaw = String(sub.ceObtainedMarks ?? '').trim();

    if (nameTrim && duplicateKeys.has(nameTrim.toLowerCase())) {
      liveMsgs.push(`Duplicate subject "${nameTrim}" is not allowed.`);
      nameInput.classList.add('input-invalid');
    } else if (nameTrim) {
      nameInput.classList.remove('input-invalid');
    }

    if (maxRaw !== '' && (Number.isNaN(check.maxNum) || check.maxNum <= 0)) {
      liveMsgs.push('Max Exam marks must be greater than 0.');
      maxInput.classList.add('input-invalid');
    } else if (maxRaw !== '') {
      maxInput.classList.remove('input-invalid');
    }

    if (check.isAbsent) {
      obtInput.classList.remove('input-invalid');
    } else if (obtRaw !== '' && (Number.isNaN(check.obtNum) || check.obtNum < 0)) {
      liveMsgs.push('Negative exam marks are not allowed.');
      obtInput.classList.add('input-invalid');
    } else if (obtRaw !== '' && !check.maxInvalid && check.obtNum > check.maxNum) {
      liveMsgs.push(`Exam marks cannot exceed Max Exam (${check.maxNum}).`);
      obtInput.classList.add('input-invalid');
    } else if (obtRaw !== '') {
      obtInput.classList.remove('input-invalid');
    }

    if (ceMaxRaw !== '' && check.ceMaxInvalid) {
      liveMsgs.push('Max CE marks cannot be negative.');
      ceMaxInput.classList.add('input-invalid');
    } else if (ceMaxRaw !== '') {
      ceMaxInput.classList.remove('input-invalid');
    }

    if (ceObtRaw !== '' && Number(ceObtRaw) < 0) {
      liveMsgs.push('Negative CE marks are not allowed.');
      ceObtInput.classList.add('input-invalid');
    } else if (ceObtRaw !== '' && !check.ceMaxInvalid && Number(ceObtRaw) > check.ceMaxNum) {
      liveMsgs.push(`CE marks cannot exceed Max CE (${check.ceMaxNum}).`);
      ceObtInput.classList.add('input-invalid');
    } else if (ceObtRaw !== '') {
      ceObtInput.classList.remove('input-invalid');
    }

    if (liveMsgs.length > 0) {
      row.classList.add('row-invalid');
      errBox.textContent = liveMsgs[0];
      errBox.classList.remove('hidden');
    } else if (check.isValid) {
      row.classList.remove('row-invalid');
      errBox.textContent = '';
      errBox.classList.add('hidden');
    } else if (row.classList.contains('row-invalid')) {
      errBox.textContent = check.errors.join(' ');
      errBox.classList.remove('hidden');
    }
  }

  function recalculateFormLivePreview() {
    const dupes = getDuplicateSubjectSet();
    const validPairs = uiState.formSubjects.filter((s) => validateSingleFormSubject(s, dupes).hasNumericPair);

    if (validPairs.length === 0) {
      dom.calcTotalMax.textContent = '0';
      dom.calcTotalObt.textContent = '0';
      dom.calcPercentage.textContent = '0.00%';
      dom.calcGrade.textContent = '—';
      dom.calcResult.textContent = 'PENDING';
      dom.calcResult.className = 'status-pill status-neutral';
      return;
    }

    const calc = evaluateSubjectsAndTotals(validPairs);
    dom.calcTotalMax.textContent = formatNum(calc.totalMaxMarks);
    dom.calcTotalObt.textContent = formatNum(calc.totalObtainedMarks);
    dom.calcPercentage.textContent = `${calc.percentage.toFixed(2)}%`;
    dom.calcGrade.textContent = calc.grade;
    dom.calcResult.textContent = calc.result.toUpperCase();
    dom.calcResult.className = `status-pill ${calc.result === 'Pass' ? 'status-pass' : 'status-fail'}`;
  }

  function handleStudentFormSubmit(e) {
    e.preventDefault();
    const errors = [];
    let firstInvalid = null;

    const req = [
      { el: dom.stuName, errId: 'err-stu-name', msg: 'Student Name is required.' },
      { el: dom.stuReg, errId: 'err-stu-reg', msg: 'Admission / Register Number is required.' },
      { el: dom.stuClass, errId: 'err-stu-class', msg: 'Please select a Class.' },
      { el: dom.stuYear, errId: 'err-stu-year', msg: 'Academic Year is required.' },
      { el: dom.stuExamName, errId: 'err-stu-exam-name', msg: 'Examination Name is required.' }
    ];

    req.forEach(({ el, errId, msg }) => {
      if (!String(el.value || '').trim()) {
        setFieldError(el, errId, msg);
        errors.push(msg);
        if (!firstInvalid) firstInvalid = el;
      } else {
        clearFieldError(el, errId);
      }
    });

    if (uiState.formSubjects.length === 0) {
      errors.push('Add at least one subject with marks.');
    } else {
      const dupes = getDuplicateSubjectSet();
      uiState.formSubjects.forEach((sub, idx) => {
        const row = dom.formSubjectsContainer.querySelector(`[data-row-id="${sub.id}"]`);
        const check = validateSingleFormSubject(sub, dupes);
        if (!row) return;

        const nameInput = row.querySelector('.sub-name-input');
        const maxInput = row.querySelector('.sub-max-input');
        const obtInput = row.querySelector('.sub-obt-input');
        const ceMaxInput = row.querySelector('.sub-ce-max-input');
        const ceObtInput = row.querySelector('.sub-ce-obt-input');
        const errBox = row.querySelector('[data-role="sub-err"]');

        nameInput.classList.toggle('input-invalid', check.nameInvalid);
        maxInput.classList.toggle('input-invalid', check.maxInvalid);
        obtInput.classList.toggle('input-invalid', check.obtInvalid);
        ceMaxInput.classList.toggle('input-invalid', check.ceMaxInvalid);
        ceObtInput.classList.toggle('input-invalid', check.ceObtInvalid);

        if (!check.isValid) {
          row.classList.add('row-invalid');
          errBox.textContent = check.errors.join(' ');
          errBox.classList.remove('hidden');
          errors.push(`Subject #${idx + 1}: ${check.errors[0]}`);
          if (!firstInvalid) {
            firstInvalid = check.nameInvalid
              ? nameInput
              : check.maxInvalid
                ? maxInput
                : check.obtInvalid
                  ? obtInput
                  : check.ceMaxInvalid
                    ? ceMaxInput
                    : ceObtInput;
          }
        } else {
          row.classList.remove('row-invalid');
          errBox.textContent = '';
          errBox.classList.add('hidden');
        }
      });
    }

    if (errors.length > 0) {
      dom.formValidationList.innerHTML = '';
      errors.slice(0, 6).forEach((msg) => {
        const li = document.createElement('li');
        li.textContent = msg;
        dom.formValidationList.appendChild(li);
      });
      dom.formValidationBanner.classList.remove('hidden');
      dom.formValidationBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      if (firstInvalid) firstInvalid.focus({ preventScroll: true });
      showToast('Please fix validation errors before saving.', 'error');
      return;
    }

    dom.formValidationBanner.classList.add('hidden');

    const selectedClassId = dom.stuClass.value;
    const cls = appData.classes.find((c) => c.id === selectedClassId);
    const academicYear = dom.stuYear.value.trim();
    const examName = dom.stuExamName.value.trim();
    const calc = evaluateSubjectsAndTotals(uiState.formSubjects);
    const nowIso = new Date().toISOString();

    if (uiState.editingStudentId) {
      const idx = appData.students.findIndex((s) => s.id === uiState.editingStudentId);
      if (idx !== -1) {
        appData.students[idx] = {
          ...appData.students[idx],
          name: dom.stuName.value.trim(),
          registerNumber: dom.stuReg.value.trim(),
          classId: selectedClassId,
          className: cls ? cls.name : selectedClassId,
          division: dom.stuDivision.value.trim().toUpperCase(),
          academicYear,
          examId: buildExamId(academicYear, examName),
          examName,
          subjects: calc.subjects,
          totalExamMax: calc.totalExamMax,
          totalExamObtained: calc.totalExamObtained,
          totalCeMax: calc.totalCeMax,
          totalCeObtained: calc.totalCeObtained,
          totalMaxMarks: calc.totalMaxMarks,
          totalObtainedMarks: calc.totalObtainedMarks,
          percentage: calc.percentage,
          grade: calc.grade,
          result: calc.result,
          updatedAt: nowIso
        };
        saveState();
        showToast(`Updated ${appData.students[idx].name}'s mark record.`, 'success');
        const updatedClassId = appData.students[idx].classId;
        resetStudentFormFields(true);
        openClassMarksheet(updatedClassId);
        return;
      }
    }

    // Create brand-new unique student record (never overwrites existing records)
    const newStudent = {
      id: uid('stu'),
      name: dom.stuName.value.trim(),
      registerNumber: dom.stuReg.value.trim(),
      classId: selectedClassId,
      className: cls ? cls.name : selectedClassId,
      division: dom.stuDivision.value.trim().toUpperCase(),
      academicYear,
      examId: buildExamId(academicYear, examName),
      examName,
      subjects: calc.subjects,
      totalExamMax: calc.totalExamMax,
      totalExamObtained: calc.totalExamObtained,
      totalCeMax: calc.totalCeMax,
      totalCeObtained: calc.totalCeObtained,
      totalMaxMarks: calc.totalMaxMarks,
      totalObtainedMarks: calc.totalObtainedMarks,
      percentage: calc.percentage,
      grade: calc.grade,
      result: calc.result,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    appData.students.push(newStudent);
    saveState();
    const divSuffix = newStudent.division ? ` (${newStudent.division})` : '';
    showToast(`Saved ${newStudent.name} to ${newStudent.className}${divSuffix}.`, 'success');
    resetStudentFormFields(true);
  }

  /* ========================================================================
     6. Manage Classes & Delete Management
     ======================================================================== */

  function renderManageClasses() {
    dom.classesGrid.innerHTML = '';
    const sorted = [...appData.classes].sort((a, b) => a.order - b.order);

    if (sorted.length === 0) {
      dom.classesGrid.innerHTML = '<div class="empty-state">No classes found. Click <strong>+ Add Class</strong> to create one.</div>';
      return;
    }

    sorted.forEach((cls) => {
      const studentsInClass = appData.students.filter((s) => s.classId === cls.id);
      const divisions = new Set(studentsInClass.map((s) => s.division).filter(Boolean));
      const configuredSubjects = Array.isArray(cls.subjects) ? cls.subjects : [];
      const subjects = new Set(configuredSubjects.map((sub) => sub.name.trim().toLowerCase()));
      const years = new Set();
      studentsInClass.forEach((s) => {
        years.add(s.academicYear);
        s.subjects.forEach((sub) => subjects.add(sub.name.trim().toLowerCase()));
      });

      const yearLabel = years.size > 0 ? Array.from(years).join(', ') : appData.settings.defaultAcademicYear;

      const card = document.createElement('article');
      card.className = 'class-card';
      card.innerHTML = `
        <div class="class-card-head">
          <h3>${escapeHtml(cls.name)}</h3>
          <span class="class-year-tag">${escapeHtml(yearLabel)}</span>
        </div>
        <div class="class-metrics">
          <div><span>Students</span><strong>${studentsInClass.length}</strong></div>
          <div><span>Divisions</span><strong>${divisions.size}</strong></div>
          <div><span>Subjects</span><strong>${subjects.size}</strong></div>
        </div>
        <div class="class-card-actions">
          <button type="button" class="btn btn-primary btn-sm btn-open-class" data-open-class="${escapeHtml(cls.id)}">
            Open Marksheet
          </button>
          <button type="button" class="btn btn-outline btn-sm" data-config-subjects="${escapeHtml(cls.id)}" title="Configure preset subjects for this class">
            Subjects (${configuredSubjects.length})
          </button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-delete-class="${escapeHtml(cls.id)}" title="Delete class">
            Delete
          </button>
        </div>
      `;
      dom.classesGrid.appendChild(card);
    });
  }

  function normalizeClassSubjects(rawSubjects) {
    if (!Array.isArray(rawSubjects)) return [];
    return rawSubjects
      .filter((s) => s && String(s.name || '').trim() && !Number.isNaN(Number(s.maxMarks)) && Number(s.maxMarks) > 0)
      .map((s) => ({
        id: typeof s.id === 'string' && s.id ? s.id : uid('csub'),
        name: String(s.name).trim(),
        maxMarks: round2(Number(s.maxMarks)),
        ceMaxMarks:
          s.ceMaxMarks !== undefined && s.ceMaxMarks !== '' && !Number.isNaN(Number(s.ceMaxMarks)) && Number(s.ceMaxMarks) >= 0
            ? round2(Number(s.ceMaxMarks))
            : 0
      }));
  }

  function createTemplateSubject(name = '', maxMarks = '', ceMaxMarks = '') {
    return { id: uid('tpl'), name, maxMarks, ceMaxMarks };
  }

  function openClassSubjectsModal(classId) {
    const cls = appData.classes.find((c) => c.id === classId);
    if (!cls) return;
    uiState.configSubjectsClassId = cls.id;
    dom.classSubjectsModalTitle.textContent = `Configure Subjects — ${cls.name}`;
    dom.errClassSubjects.textContent = '';

    const existing = Array.isArray(cls.subjects) ? cls.subjects : [];
    uiState.templateSubjects =
      existing.length > 0
        ? existing.map((s) =>
            createTemplateSubject(s.name, String(s.maxMarks), s.ceMaxMarks > 0 ? String(s.ceMaxMarks) : '')
          )
        : [createTemplateSubject(), createTemplateSubject(), createTemplateSubject()];

    renderTemplateSubjectRows();
    openModal('class-subjects-modal');
  }

  function renderTemplateSubjectRows() {
    dom.classSubjectsList.innerHTML = '';
    dom.classSubjectsModalCount.textContent = `${uiState.templateSubjects.length} subject row${
      uiState.templateSubjects.length === 1 ? '' : 's'
    }`;

    if (uiState.templateSubjects.length === 0) {
      dom.classSubjectsList.innerHTML =
        '<div class="empty-state">No subjects configured. Click <strong>+ Add Subject</strong> or save to clear presets.</div>';
      return;
    }

    uiState.templateSubjects.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'template-subject-row';
      row.dataset.tplId = item.id;
      row.innerHTML = `
        <div class="template-row-grid">
          <div class="subject-idx-wrap">
            <span class="subject-idx">${idx + 1}</span>
          </div>
          <div class="template-name-cell">
            <label class="mobile-label">Subject Name</label>
            <input type="text" class="tpl-name-input" placeholder="e.g., Arabic" maxlength="80" value="${escapeHtml(item.name)}" />
          </div>
          <div>
            <label class="mobile-label">Max Exam</label>
            <input type="number" class="tpl-max-input" placeholder="80" min="1" step="any" value="${escapeHtml(String(item.maxMarks))}" />
          </div>
          <div>
            <label class="mobile-label">Max CE</label>
            <input type="number" class="tpl-ce-max-input" placeholder="20" min="0" step="any" value="${escapeHtml(String(item.ceMaxMarks))}" />
          </div>
          <div>
            <button type="button" class="btn-icon-remove" data-remove-tpl="${escapeHtml(item.id)}" title="Remove subject" aria-label="Remove subject ${idx + 1}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </button>
          </div>
        </div>
      `;
      dom.classSubjectsList.appendChild(row);
    });
  }

  function handleTemplateSubjectInput(e) {
    const row = e.target.closest('.template-subject-row');
    if (!row) return;
    const item = uiState.templateSubjects.find((t) => t.id === row.dataset.tplId);
    if (!item) return;

    if (e.target.classList.contains('tpl-name-input')) item.name = e.target.value;
    if (e.target.classList.contains('tpl-max-input')) item.maxMarks = e.target.value;
    if (e.target.classList.contains('tpl-ce-max-input')) item.ceMaxMarks = e.target.value;
    dom.errClassSubjects.textContent = '';
  }

  function handleTemplateSubjectClick(e) {
    const btn = e.target.closest('[data-remove-tpl]');
    if (!btn) return;
    const id = btn.dataset.removeTpl;
    uiState.templateSubjects = uiState.templateSubjects.filter((t) => t.id !== id);
    renderTemplateSubjectRows();
    dom.errClassSubjects.textContent = '';
  }

  function handleSaveClassSubjects(e) {
    e.preventDefault();
    const cls = appData.classes.find((c) => c.id === uiState.configSubjectsClassId);
    if (!cls) return;

    // Ignore completely blank rows so users don't get stuck on empty placeholder rows
    const nonEmptyRows = uiState.templateSubjects.filter(
      (t) =>
        String(t.name || '').trim() !== '' ||
        String(t.maxMarks ?? '').trim() !== '' ||
        String(t.ceMaxMarks ?? '').trim() !== ''
    );

    const seenNames = new Set();
    const validated = [];

    for (let i = 0; i < nonEmptyRows.length; i += 1) {
      const t = nonEmptyRows[i];
      const name = String(t.name || '').trim();
      const maxNum = Number(String(t.maxMarks ?? '').trim());
      const ceRaw = String(t.ceMaxMarks ?? '').trim();
      const ceNum = ceRaw === '' ? 0 : Number(ceRaw);

      if (!name) {
        dom.errClassSubjects.textContent = `Row #${i + 1}: Subject name is required.`;
        return;
      }
      const key = name.toLowerCase();
      if (seenNames.has(key)) {
        dom.errClassSubjects.textContent = `Duplicate subject "${name}" is not allowed.`;
        return;
      }
      if (String(t.maxMarks ?? '').trim() === '' || Number.isNaN(maxNum) || maxNum <= 0) {
        dom.errClassSubjects.textContent = `Row #${i + 1} (${name}): Max Exam marks must be greater than 0.`;
        return;
      }
      if (ceRaw !== '' && (Number.isNaN(ceNum) || ceNum < 0)) {
        dom.errClassSubjects.textContent = `Row #${i + 1} (${name}): Max CE marks cannot be negative.`;
        return;
      }

      seenNames.add(key);
      validated.push({
        id: uid('csub'),
        name,
        maxMarks: round2(maxNum),
        ceMaxMarks: round2(ceNum)
      });
    }

    cls.subjects = validated;
    saveState();
    closeModal('class-subjects-modal');
    if (uiState.currentView === 'manage-classes') renderManageClasses();
    if (uiState.currentView === 'add-student' && !uiState.editingStudentId && dom.stuClass.value === cls.id) {
      applyClassSubjectsToForm(cls.id, false);
    }
    showToast(`Saved ${validated.length} subject${validated.length === 1 ? '' : 's'} for ${cls.name}.`, 'success');
  }

  function handleAddClassSubmit(e) {
    e.preventDefault();
    const rawName = dom.newClassNameInput.value.trim();
    if (!rawName) {
      setFieldError(dom.newClassNameInput, 'err-new-class-name', 'Class name is required.');
      return;
    }
    const exists = appData.classes.some((c) => c.name.toLowerCase() === rawName.toLowerCase());
    if (exists) {
      setFieldError(dom.newClassNameInput, 'err-new-class-name', `"${rawName}" already exists.`);
      return;
    }

    const maxOrder = appData.classes.reduce((max, c) => Math.max(max, c.order || 0), 0);
    const newCls = {
      id: uid('cls'),
      name: rawName,
      order: maxOrder + 1,
      subjects: []
    };
    appData.classes.push(newCls);
    saveState();
    closeModal('add-class-modal');
    renderManageClasses();
    showToast(`Added ${rawName}. Configure its subjects now or later.`, 'success');
  }

  function confirmDeleteClass(classId) {
    const cls = appData.classes.find((c) => c.id === classId);
    if (!cls) return;
    const count = appData.students.filter((s) => s.classId === classId).length;
    const msg =
      count > 0
        ? `Delete "${cls.name}" and its ${count} saved student record${count === 1 ? '' : 's'}? This cannot be undone.`
        : `Delete "${cls.name}"?`;

    openConfirmModal('Delete Class', msg, () => {
      appData.classes = appData.classes.filter((c) => c.id !== classId);
      appData.students = appData.students.filter((s) => s.classId !== classId);
      if (uiState.selectedClassId === classId) uiState.selectedClassId = null;
      saveState();
      renderManageClasses();
      showToast(`Deleted ${cls.name}.`);
    });
  }

  function confirmDeleteStudent(studentId) {
    const stu = findStudentById(studentId);
    if (!stu) return;

    const regPart = stu.registerNumber ? ` (${stu.registerNumber})` : '';
    openConfirmModal(
      'Delete Student Record',
      `Are you sure you want to permanently delete ${stu.name}${regPart}?`,
      () => {
        appData.students = appData.students.filter((s) => s.id !== studentId);
        saveState();
        showToast(`Deleted ${stu.name}.`);
        if (uiState.currentView === 'student-result') {
          if (uiState.previousViewBeforeResult === 'class-marksheet' && uiState.selectedClassId) {
            openClassMarksheet(uiState.selectedClassId);
          } else {
            navigateTo(uiState.previousViewBeforeResult || 'student-records');
          }
        } else {
          renderCurrentView();
        }
      }
    );
  }

  /* ========================================================================
     7. Class-wise Student Mark Sheet (Spreadsheet View)
     ======================================================================== */

  function openClassMarksheet(classId) {
    uiState.selectedClassId = classId;
    populateClassFilterDropdowns(classId);
    navigateTo('class-marksheet');
  }

  function populateClassFilterDropdowns(classId) {
    const classStudents = appData.students.filter((s) => s.classId === classId);

    const prevDiv = dom.filterDivision.value;
    const prevYear = dom.filterYear.value;
    const prevExam = dom.filterExam.value;

    const divisions = Array.from(new Set(classStudents.map((s) => s.division).filter(Boolean))).sort();
    const years = Array.from(new Set(classStudents.map((s) => s.academicYear))).sort();
    const exams = Array.from(new Set(classStudents.map((s) => s.examName))).sort();

    fillSelectOptions(dom.filterDivision, divisions, 'ALL', 'All Divisions', prevDiv);
    fillSelectOptions(dom.filterYear, years, 'ALL', 'All Academic Years', prevYear);
    fillSelectOptions(dom.filterExam, exams, 'ALL', 'All Examinations', prevExam);

    dom.filterResult.value = 'ALL';
    dom.filterSearch.value = '';
  }

  function fillSelectOptions(selectEl, values, allValue, allLabel, previous) {
    selectEl.innerHTML = '';
    const allOpt = document.createElement('option');
    allOpt.value = allValue;
    allOpt.textContent = allLabel;
    selectEl.appendChild(allOpt);

    values.forEach((val) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = val;
      selectEl.appendChild(opt);
    });

    if (previous && Array.from(selectEl.options).some((o) => o.value === previous)) {
      selectEl.value = previous;
    }
  }

  function getFilteredClassSheetData() {
    const cls = appData.classes.find((c) => c.id === uiState.selectedClassId);
    const classStudents = appData.students.filter((s) => s.classId === uiState.selectedClassId);

    const divFilter = dom.filterDivision.value || 'ALL';
    const yearFilter = dom.filterYear.value || 'ALL';
    const examFilter = dom.filterExam.value || 'ALL';
    const resultFilter = dom.filterResult.value || 'ALL';
    const search = dom.filterSearch.value.trim().toLowerCase();

    let filtered = classStudents.filter((s) => {
      if (divFilter !== 'ALL' && s.division !== divFilter) return false;
      if (yearFilter !== 'ALL' && s.academicYear !== yearFilter) return false;
      if (examFilter !== 'ALL' && s.examName !== examFilter) return false;
      if (resultFilter !== 'ALL' && s.result !== resultFilter) return false;
      if (search && !s.name.toLowerCase().includes(search) && !s.registerNumber.toLowerCase().includes(search)) {
        return false;
      }
      return true;
    });

    // Always sort orderly by Admission / Register Number ascending
    filtered = [...filtered].sort(
      (a, b) =>
        (a.registerNumber || '').localeCompare(b.registerNumber || '', undefined, {
          numeric: true,
          sensitivity: 'base'
        }) || a.name.localeCompare(b.name)
    );

    // Build ordered unique subject columns across filtered students
    const subjectMap = new Map();
    filtered.forEach((stu) => {
      stu.subjects.forEach((sub) => {
        const key = sub.name.trim().toLowerCase();
        if (!subjectMap.has(key)) {
          subjectMap.set(key, sub.name.trim());
        }
      });
    });

    return {
      cls,
      students: filtered,
      subjectColumns: Array.from(subjectMap.entries()).map(([key, label]) => ({ key, label })),
      filters: { divFilter, yearFilter, examFilter }
    };
  }

  function renderClassSpreadsheet() {
    if (!uiState.selectedClassId) return;
    const { cls, students, subjectColumns, filters } = getFilteredClassSheetData();
    const className = cls ? cls.name : 'Selected Class';

    dom.sheetClassHeading.textContent = `${className} — Class Marksheet`;
    const divLabel = filters.divFilter === 'ALL' ? 'All Divisions' : `Division ${filters.divFilter}`;
    const yearLabel = filters.yearFilter === 'ALL' ? 'All Academic Years' : filters.yearFilter;
    const examLabel = filters.examFilter === 'ALL' ? 'All Examinations' : filters.examFilter;
    dom.sheetClassSubheading.textContent = `${divLabel} • ${yearLabel} • ${examLabel}`;
    dom.spreadsheetContextLabel.textContent = `${className} (${divLabel})`;
    dom.spreadsheetCountLabel.textContent = `${students.length} student${students.length === 1 ? '' : 's'} • ${subjectColumns.length} subject column${subjectColumns.length === 1 ? '' : 's'}`;

    // Render dynamic 2-row grouped table header (Reg. No. first, then Student Name, then Subject -> TE | CE)
    dom.spreadsheetThead.innerHTML = '';
    const headTr1 = document.createElement('tr');
    const headTr2 = document.createElement('tr');

    const thReg = document.createElement('th');
    thReg.className = 'sticky-col-1';
    thReg.rowSpan = 2;
    thReg.textContent = 'Reg. No.';

    const thStu = document.createElement('th');
    thStu.className = 'sticky-col-2';
    thStu.rowSpan = 2;
    thStu.textContent = 'Student Name';

    headTr1.append(thReg, thStu);

    subjectColumns.forEach((col) => {
      const thGroup = document.createElement('th');
      thGroup.colSpan = 2;
      thGroup.className = 'sub-group-th';
      thGroup.textContent = col.label;
      headTr1.appendChild(thGroup);

      const thTe = document.createElement('th');
      thTe.className = 'sub-col-th';
      thTe.textContent = 'TE';

      const thCe = document.createElement('th');
      thCe.className = 'sub-col-th';
      thCe.textContent = 'CE';

      headTr2.append(thTe, thCe);
    });

    const tailHeaders = [
      { label: 'Total', cls: 'num' },
      { label: '%', cls: 'num' },
      { label: 'Grade', cls: '' },
      { label: 'Result', cls: '' },
      { label: 'Actions', cls: '' }
    ];
    tailHeaders.forEach((h) => {
      const th = document.createElement('th');
      th.className = h.cls;
      th.rowSpan = 2;
      th.textContent = h.label;
      headTr1.appendChild(th);
    });
    dom.spreadsheetThead.append(headTr1, headTr2);

    // Render dynamic student rows (ordered by Register Number)
    dom.spreadsheetTbody.innerHTML = '';
    if (students.length === 0) {
      dom.spreadsheetEmpty.classList.remove('hidden');
      return;
    }
    dom.spreadsheetEmpty.classList.add('hidden');

    students.forEach((stu) => {
      const tr = document.createElement('tr');

      const tdReg = document.createElement('td');
      tdReg.className = 'sticky-col-1';
      tdReg.textContent = stu.registerNumber || '—';

      const tdName = document.createElement('td');
      tdName.className = 'sticky-col-2';
      tdName.innerHTML = `
        <button type="button" class="student-link-btn" data-view-student="${escapeHtml(stu.id)}">
          ${escapeHtml(stu.name)}
        </button>
        ${stu.division ? `<span class="student-sub-info">Div ${escapeHtml(stu.division)}</span>` : ''}
      `;

      tr.append(tdReg, tdName);

      // Map student's subjects by lowercase name
      const stuSubMap = new Map();
      stu.subjects.forEach((s) => stuSubMap.set(s.name.trim().toLowerCase(), s));

      subjectColumns.forEach((col) => {
        const tdTe = document.createElement('td');
        const tdCe = document.createElement('td');
        const subMatch = stuSubMap.get(col.key);

        if (subMatch) {
          if (subMatch.isAbsent) {
            tdTe.className = 'absent-cell';
            tdTe.textContent = 'AB';
            tdTe.title = `${subMatch.name} (TE): Absent (Fail) — 0 / ${formatNum(subMatch.maxMarks)}`;
          } else {
            tdTe.className = 'num';
            tdTe.textContent = formatNum(subMatch.obtainedMarks);
            tdTe.title = `${subMatch.name} (TE): ${formatNum(subMatch.obtainedMarks)} / ${formatNum(subMatch.maxMarks)}`;
          }

          if (subMatch.ceMaxMarks > 0 || subMatch.ceObtainedMarks > 0) {
            tdCe.className = 'num';
            tdCe.textContent = formatNum(subMatch.ceObtainedMarks);
            tdCe.title = `${subMatch.name} (CE): ${formatNum(subMatch.ceObtainedMarks)} / ${formatNum(subMatch.ceMaxMarks)}`;
          } else {
            tdCe.className = 'dash-cell';
            tdCe.textContent = '—';
          }
        } else {
          tdTe.className = 'dash-cell';
          tdTe.textContent = '—';
          tdCe.className = 'dash-cell';
          tdCe.textContent = '—';
        }
        tr.append(tdTe, tdCe);
      });

      const tdTotal = document.createElement('td');
      tdTotal.className = 'num';
      tdTotal.innerHTML = `<strong>${formatNum(stu.totalObtainedMarks)}</strong>`;
      tdTotal.title = `Out of ${formatNum(stu.totalMaxMarks)}`;

      const tdPct = document.createElement('td');
      tdPct.className = 'num';
      tdPct.textContent = `${stu.percentage.toFixed(2)}%`;

      const tdGrade = document.createElement('td');
      tdGrade.innerHTML = `<strong>${escapeHtml(stu.grade)}</strong>`;

      const tdResult = document.createElement('td');
      tdResult.innerHTML = `<span class="status-pill ${
        stu.result === 'Pass' ? 'status-pass' : 'status-fail'
      }">${escapeHtml(stu.result)}</span>`;

      const tdActions = document.createElement('td');
      tdActions.innerHTML = `
        <div class="table-actions">
          <button type="button" class="btn btn-outline btn-xs" data-view-student="${escapeHtml(stu.id)}">Result</button>
          <button type="button" class="btn btn-outline btn-xs" data-edit-student="${escapeHtml(stu.id)}">Edit</button>
          <button type="button" class="btn btn-outline btn-xs" data-pdf-student="${escapeHtml(stu.id)}">PDF</button>
          <button type="button" class="btn btn-danger-outline btn-xs" data-delete-student="${escapeHtml(stu.id)}">Delete</button>
        </div>
      `;

      tr.append(tdTotal, tdPct, tdGrade, tdResult, tdActions);
      dom.spreadsheetTbody.appendChild(tr);
    });
  }

  /* ========================================================================
     8. Individual Student Result Page
     ======================================================================== */

  function openStudentResult(studentId, fromView = 'class-marksheet') {
    const stu = findStudentById(studentId);
    if (!stu) return;
    uiState.selectedStudentId = stu.id;
    uiState.selectedClassId = stu.classId;
    uiState.previousViewBeforeResult = fromView;
    navigateTo('student-result');
  }

  function renderIndividualResultView() {
    const stu = findStudentById(uiState.selectedStudentId);
    if (!stu) {
      navigateTo('dashboard');
      return;
    }

    const reportCardEl = document.getElementById('individual-report-card');
    if (reportCardEl) {
      reportCardEl.classList.toggle('compact-report', stu.subjects.length > 10);
    }

    const s = appData.settings;
    if (s.schoolLogo) {
      dom.repLogoImg.src = s.schoolLogo;
      dom.repLogoWrap.classList.remove('hidden');
    } else {
      dom.repLogoImg.removeAttribute('src');
      dom.repLogoWrap.classList.add('hidden');
    }

    dom.repSchoolName.textContent = s.schoolName;
    dom.repSchoolAddress.textContent = s.schoolAddress || '';
    dom.repSchoolAddress.classList.toggle('hidden', !s.schoolAddress);
    dom.repSchoolContact.textContent = s.schoolContact || '';
    dom.repSchoolContact.classList.toggle('hidden', !s.schoolContact);

    dom.repStuName.textContent = stu.name;
    dom.repStuReg.textContent = stu.registerNumber || '—';
    dom.repStuClass.textContent = stu.className;
    dom.repStuDivision.textContent = stu.division || '—';
    dom.repStuYear.textContent = stu.academicYear;
    dom.repStuExam.textContent = stu.examName;
    dom.repExamDate.textContent = formatDisplayDate(getTodayISO());
    dom.repPrincipalName.textContent = s.principalName || '';

    dom.repMarksTbody.innerHTML = '';
    stu.subjects.forEach((sub, idx) => {
      const tr = document.createElement('tr');
      const statusText = sub.isAbsent ? 'Absent (Fail)' : sub.passed ? 'Pass' : 'Fail';
      const statusCls = sub.passed && !sub.isAbsent ? 'status-pass' : 'status-fail';
      const hasCe = sub.ceMaxMarks > 0 || sub.ceObtainedMarks > 0;
      const subTotalObt = sub.subjectObtainedMarks !== undefined ? sub.subjectObtainedMarks : sub.obtainedMarks + (sub.ceObtainedMarks || 0);
      const subTotalMax = sub.subjectMaxMarks !== undefined ? sub.subjectMaxMarks : sub.maxMarks + (sub.ceMaxMarks || 0);
      tr.innerHTML = `
        <td>${idx + 1}</td>
        <td>${escapeHtml(sub.name)}</td>
        <td class="num">${formatNum(sub.maxMarks)}</td>
        <td class="num">${sub.isAbsent ? '<strong class="text-danger">AB</strong>' : formatNum(sub.obtainedMarks)}</td>
        <td class="num">${hasCe ? formatNum(sub.ceMaxMarks) : '—'}</td>
        <td class="num">${hasCe ? formatNum(sub.ceObtainedMarks) : '—'}</td>
        <td class="num"><strong>${formatNum(subTotalObt)}</strong> / ${formatNum(subTotalMax)}</td>
        <td class="num">${sub.percentage.toFixed(2)}%</td>
        <td><span class="status-pill ${statusCls}">${statusText}</span></td>
      `;
      dom.repMarksTbody.appendChild(tr);
    });

    const examMaxSum = stu.totalExamMax !== undefined ? stu.totalExamMax : stu.totalMaxMarks;
    const examObtSum = stu.totalExamObtained !== undefined ? stu.totalExamObtained : stu.totalObtainedMarks;
    const ceMaxSum = stu.totalCeMax || 0;
    const ceObtSum = stu.totalCeObtained || 0;

    dom.repTableExamMax.textContent = formatNum(examMaxSum);
    dom.repTableExamObt.textContent = formatNum(examObtSum);
    dom.repTableCeMax.textContent = ceMaxSum > 0 ? formatNum(ceMaxSum) : '—';
    dom.repTableCeObt.textContent = ceMaxSum > 0 || ceObtSum > 0 ? formatNum(ceObtSum) : '—';
    dom.repTableTotal.textContent = `${formatNum(stu.totalObtainedMarks)} / ${formatNum(stu.totalMaxMarks)}`;
    dom.repTablePct.textContent = `${stu.percentage.toFixed(2)}%`;
    dom.repTableStatus.innerHTML = `<span class="status-pill ${
      stu.result === 'Pass' ? 'status-pass' : 'status-fail'
    }">${escapeHtml(stu.result)}</span>`;

    dom.repSumMax.textContent = formatNum(stu.totalMaxMarks);
    dom.repSumObt.textContent = formatNum(stu.totalObtainedMarks);
    dom.repSumPct.textContent = `${stu.percentage.toFixed(2)}%`;
    dom.repSumGrade.textContent = stu.grade;

    dom.repSumResult.textContent = stu.result.toUpperCase();
    dom.repSumResult.className = stu.result === 'Pass' ? 'is-pass' : 'is-fail';

    dom.resultBackBtn.textContent =
      uiState.previousViewBeforeResult === 'student-records'
        ? '← Back to Student Records'
        : uiState.previousViewBeforeResult === 'dashboard'
          ? '← Back to Dashboard'
          : '← Back to Class Marksheet';
  }

  /* ========================================================================
     9. Global Student Records View
     ======================================================================== */

  function renderStudentRecordsView() {
    const search = dom.recSearch.value.trim().toLowerCase();
    const clsFilter = dom.recFilterClass.value || 'ALL';
    const divFilter = dom.recFilterDivision.value || 'ALL';
    const resFilter = dom.recFilterResult.value || 'ALL';

    const list = appData.students
      .filter((stu) => {
        if (clsFilter !== 'ALL' && stu.classId !== clsFilter) return false;
        if (divFilter !== 'ALL' && stu.division !== divFilter) return false;
        if (resFilter !== 'ALL' && stu.result !== resFilter) return false;
        if (search && !stu.name.toLowerCase().includes(search) && !stu.registerNumber.toLowerCase().includes(search)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    dom.recordsCountLabel.textContent = `${list.length} student record${list.length === 1 ? '' : 's'}`;
    dom.recordsTbody.innerHTML = '';

    if (list.length === 0) {
      dom.recordsEmpty.classList.remove('hidden');
      return;
    }
    dom.recordsEmpty.classList.add('hidden');

    list.forEach((stu, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${idx + 1}</td>
        <td>
          <button type="button" class="student-link-btn" data-view-student="${escapeHtml(stu.id)}">
            ${escapeHtml(stu.name)}
          </button>
        </td>
        <td>${escapeHtml(stu.registerNumber || '—')}</td>
        <td>${escapeHtml(stu.className)}${stu.division ? ` (${escapeHtml(stu.division)})` : ''}</td>
        <td>${escapeHtml(stu.academicYear)}</td>
        <td>${escapeHtml(stu.examName)}</td>
        <td class="num">${formatNum(stu.totalObtainedMarks)} / ${formatNum(stu.totalMaxMarks)}</td>
        <td class="num">${stu.percentage.toFixed(2)}%</td>
        <td><strong>${escapeHtml(stu.grade)}</strong></td>
        <td><span class="status-pill ${stu.result === 'Pass' ? 'status-pass' : 'status-fail'}">${escapeHtml(stu.result)}</span></td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn btn-outline btn-xs" data-view-student="${escapeHtml(stu.id)}">View</button>
            <button type="button" class="btn btn-outline btn-xs" data-edit-student="${escapeHtml(stu.id)}">Edit</button>
            <button type="button" class="btn btn-outline btn-xs" data-pdf-student="${escapeHtml(stu.id)}">PDF</button>
            <button type="button" class="btn btn-danger-outline btn-xs" data-delete-student="${escapeHtml(stu.id)}">Delete</button>
          </div>
        </td>
      `;
      dom.recordsTbody.appendChild(tr);
    });
  }

  /* ========================================================================
     10. PDF Generation (jsPDF + jsPDF-AutoTable)
     ======================================================================== */

  function ensurePdfLibraryAvailable() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      showToast('jsPDF library failed to load. Check internet connection or print using browser.', 'error');
      return false;
    }
    return true;
  }

  async function resolveLogoAsPngDataUrl() {
    const logoSrc = appData.settings.schoolLogo;
    if (!logoSrc) return null;
    if (logoSrc.startsWith('data:image/png') || logoSrc.startsWith('data:image/jpeg')) {
      return logoSrc;
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 128;
          canvas.height = img.naturalHeight || 128;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch (err) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = logoSrc;
    });
  }

  /**
   * Section 7: Complete Class Marksheet PDF (A4 Landscape, Multi-page, Repeating Headings)
   */
  async function downloadCurrentClassPdf() {
    if (!ensurePdfLibraryAvailable()) return;

    const { cls, students, subjectColumns, filters } = getFilteredClassSheetData();
    if (students.length === 0) {
      showToast('No students match the selected filters to export.', 'error');
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth(); // 297mm
    const pageH = doc.internal.pageSize.getHeight(); // 210mm
    const margin = 12;

    const logoDataUrl = await resolveLogoAsPngDataUrl();
    const settings = appData.settings;
    const className = cls ? cls.name : 'Class';
    const divText = filters.divFilter === 'ALL' ? 'All Divisions' : `Division ${filters.divFilter}`;
    const yearText = filters.yearFilter === 'ALL' ? settings.defaultAcademicYear : filters.yearFilter;
    const examText = filters.examFilter === 'ALL' ? 'All Examinations' : filters.examFilter;
    const generatedDate = formatDisplayDate(getTodayISO());

    // Header on Page 1
    let headerY = 12;
    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, 'PNG', margin, headerY, 16, 16);
      } catch (e) {
        // Ignore image decoding failure gracefully
      }
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 41, 77);
    doc.text(settings.schoolName.toUpperCase(), pageW / 2, headerY + 5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    if (settings.schoolAddress) {
      doc.text(settings.schoolAddress, pageW / 2, headerY + 10, { align: 'center' });
    }
    if (settings.schoolContact) {
      doc.text(settings.schoolContact, pageW / 2, headerY + (settings.schoolAddress ? 14.5 : 10), { align: 'center' });
    }

    // Banner bar
    doc.setFillColor(15, 41, 77);
    doc.rect(margin, headerY + 18, pageW - margin * 2, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text('COMPLETE CLASS MARKSHEET', pageW / 2, headerY + 22.8, { align: 'center' });

    // Metadata strip
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    const metaLine = `Class: ${className}   |   Division: ${divText}   |   Academic Year: ${yearText}   |   Examination: ${examText}   |   Students: ${students.length}`;
    doc.text(metaLine, margin, headerY + 30.5);

    // 2-Row Grouped Table Head (Reg. No. first, then Student Name, then Subject -> TE | CE) & Body
    const headRow1 = [
      { content: 'Reg. No.', rowSpan: 2, styles: { halign: 'left', valign: 'middle' } },
      { content: 'Student Name', rowSpan: 2, styles: { halign: 'left', valign: 'middle' } },
      ...subjectColumns.map((c) => ({ content: c.label, colSpan: 2, styles: { halign: 'center' } })),
      { content: 'Total', rowSpan: 2, styles: { halign: 'right', valign: 'middle' } },
      { content: '%', rowSpan: 2, styles: { halign: 'right', valign: 'middle' } },
      { content: 'Grade', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'Result', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } }
    ];
    const headRow2 = subjectColumns.flatMap(() => [
      { content: 'TE', styles: { halign: 'center', fillColor: [23, 58, 110] } },
      { content: 'CE', styles: { halign: 'center', fillColor: [23, 58, 110] } }
    ]);
    const head = subjectColumns.length > 0 ? [headRow1, headRow2] : [headRow1];

    const body = students.map((stu) => {
      const subMap = new Map();
      stu.subjects.forEach((s) => subMap.set(s.name.trim().toLowerCase(), s));
      const subjectCells = subjectColumns.flatMap((col) => {
        const match = subMap.get(col.key);
        if (!match) return ['-', '-'];
        const teCell = match.isAbsent ? 'AB' : formatNum(match.obtainedMarks);
        const ceCell = match.ceMaxMarks > 0 || match.ceObtainedMarks > 0 ? formatNum(match.ceObtainedMarks) : '-';
        return [teCell, ceCell];
      });
      return [
        stu.registerNumber || '-',
        stu.name,
        ...subjectCells,
        formatNum(stu.totalObtainedMarks),
        `${stu.percentage.toFixed(2)}%`,
        stu.grade,
        stu.result
      ];
    });

    const totalColIndex = 2 + subjectColumns.length * 2;
    const resultColIndex = totalColIndex + 3;

    doc.autoTable({
      head,
      body,
      startY: headerY + 34,
      margin: { top: 14, right: margin, bottom: 20, left: margin },
      showHead: 'everyPage',
      theme: 'grid',
      styles: {
        fontSize: subjectColumns.length > 5 ? 7 : 8,
        cellPadding: 2,
        overflow: 'linebreak',
        lineColor: [180, 195, 215],
        lineWidth: 0.2,
        textColor: [15, 23, 42],
        valign: 'middle'
      },
      headStyles: {
        fillColor: [15, 41, 77],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center'
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      },
      columnStyles: {
        0: { halign: 'left', fontStyle: 'bold', minCellWidth: 22 },
        1: { halign: 'left', fontStyle: 'bold', minCellWidth: 30 },
        [totalColIndex]: { halign: 'right', fontStyle: 'bold' },
        [totalColIndex + 1]: { halign: 'right' },
        [totalColIndex + 2]: { halign: 'center', fontStyle: 'bold' },
        [resultColIndex]: { halign: 'center', fontStyle: 'bold' }
      },
      didParseCell: (data) => {
        if (data.section === 'body') {
          if (data.column.index >= 2 && data.column.index < totalColIndex) {
            if (data.cell.raw === 'AB') {
              data.cell.styles.halign = 'center';
              data.cell.styles.fontStyle = 'bold';
              data.cell.styles.textColor = [185, 28, 28];
            } else {
              data.cell.styles.halign = data.cell.raw === '-' ? 'center' : 'right';
            }
          }
          if (data.column.index === resultColIndex) {
            data.cell.styles.textColor = data.cell.raw === 'Pass' ? [22, 101, 52] : [185, 28, 28];
          }
        }
      }
    });

    // Signature block after table (add page if needed so signatures never collide)
    let finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 12 : headerY + 50;
    if (finalY > pageH - 28) {
      doc.addPage();
      finalY = 24;
    }

    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);

    // Teacher signature
    doc.line(margin, finalY + 10, margin + 55, finalY + 10);
    doc.text("Class Teacher's Signature", margin + 27.5, finalY + 15, { align: 'center' });

    // Date
    doc.text(`Date: ${generatedDate}`, pageW / 2, finalY + 13, { align: 'center' });

    // Principal signature
    doc.line(pageW - margin - 55, finalY + 10, pageW - margin, finalY + 10);
    const principalLabel = settings.principalName ? `Principal (${settings.principalName})` : "Principal's Signature";
    doc.text(principalLabel, pageW - margin - 27.5, finalY + 15, { align: 'center' });

    // Page numbers on all pages
    const totalPages = doc.internal.getNumberOfPages();
    for (let p = 1; p <= totalPages; p += 1) {
      doc.setPage(p);
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated on ${generatedDate}`, margin, pageH - 7);
      doc.text(`Page ${p} of ${totalPages}`, pageW - margin, pageH - 7, { align: 'right' });
    }

    const fileName = `${sanitizeFilePart(className)}_${sanitizeFilePart(divText)}_Marksheet.pdf`;
    doc.save(fileName);
    showToast(`Downloaded ${fileName}`, 'success');
  }

  /**
   * Section 8: Individual Student PDF (A4 Portrait, Official Report Card)
   */
  async function downloadIndividualPdf(student) {
    if (!ensurePdfLibraryAvailable()) return;

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth(); // 210mm
    const pageH = doc.internal.pageSize.getHeight(); // 297mm
    const margin = 14;

    const settings = appData.settings;
    const logoDataUrl = await resolveLogoAsPngDataUrl();

    // Outer & inner official certificate borders
    doc.setDrawColor(15, 41, 77);
    doc.setLineWidth(0.8);
    doc.rect(8, 8, pageW - 16, pageH - 16);
    doc.setDrawColor(147, 197, 253);
    doc.setLineWidth(0.35);
    doc.rect(10.5, 10.5, pageW - 21, pageH - 21);

    // Header
    let y = 18;
    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, 'PNG', margin + 2, y - 2, 18, 18);
      } catch (e) {
        // Ignore invalid image safely
      }
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 41, 77);
    doc.text(settings.schoolName.toUpperCase(), pageW / 2, y + 4, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    if (settings.schoolAddress) {
      doc.text(settings.schoolAddress, pageW / 2, y + 9.5, { align: 'center' });
    }
    if (settings.schoolContact) {
      doc.setFontSize(8.5);
      doc.text(settings.schoolContact, pageW / 2, y + (settings.schoolAddress ? 14.2 : 9.5), { align: 'center' });
    }

    y += 19;
    doc.setDrawColor(15, 41, 77);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageW - margin, y);

    // Banner
    y += 4;
    doc.setFillColor(15, 41, 77);
    doc.rect(margin, y, pageW - margin * 2, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text('OFFICIAL STATEMENT OF MARKS', pageW / 2, y + 5.5, { align: 'center' });

    // Student Info Box
    y += 12;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, pageW - margin * 2, 24, 'FD');

    const col1X = margin + 4;
    const col2X = pageW / 2 + 4;
    doc.setFontSize(9.2);

    const drawPair = (x, rowY, label, value) => {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(100, 116, 139);
      doc.text(`${label}:`, x, rowY);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(String(value || '—'), x + 33, rowY);
    };

    drawPair(col1X, y + 6.5, 'Student Name', student.name);
    drawPair(col2X, y + 6.5, 'Register No.', student.registerNumber || '—');
    drawPair(col1X, y + 13, 'Class / Div', student.division ? `${student.className} - ${student.division}` : student.className);
    drawPair(col2X, y + 13, 'Academic Year', student.academicYear);
    drawPair(col1X, y + 19.5, 'Examination', student.examName);
    drawPair(col2X, y + 19.5, 'Report Date', formatDisplayDate(getTodayISO()));

    // Subject Marks Table (Exam TE + CE separated, auto-scaled to fit strictly on 1 A4 Portrait page)
    y += 28;
    const bodyRows = student.subjects.map((sub, idx) => {
      const hasCe = sub.ceMaxMarks > 0 || sub.ceObtainedMarks > 0;
      const subObt = sub.subjectObtainedMarks !== undefined ? sub.subjectObtainedMarks : sub.obtainedMarks + (sub.ceObtainedMarks || 0);
      const subMax = sub.subjectMaxMarks !== undefined ? sub.subjectMaxMarks : sub.maxMarks + (sub.ceMaxMarks || 0);
      return [
        String(idx + 1),
        sub.name,
        formatNum(sub.maxMarks),
        sub.isAbsent ? 'AB' : formatNum(sub.obtainedMarks),
        hasCe ? formatNum(sub.ceMaxMarks) : '-',
        hasCe ? formatNum(sub.ceObtainedMarks) : '-',
        `${formatNum(subObt)} / ${formatNum(subMax)}`,
        `${sub.percentage.toFixed(2)}%`,
        sub.isAbsent ? 'Absent (Fail)' : sub.passed ? 'Pass' : 'Fail'
      ];
    });

    const examMaxSum = student.totalExamMax !== undefined ? student.totalExamMax : student.totalMaxMarks;
    const examObtSum = student.totalExamObtained !== undefined ? student.totalExamObtained : student.totalObtainedMarks;
    const ceMaxSum = student.totalCeMax || 0;
    const ceObtSum = student.totalCeObtained || 0;

    bodyRows.push([
      '',
      'TOTAL',
      formatNum(examMaxSum),
      formatNum(examObtSum),
      ceMaxSum > 0 ? formatNum(ceMaxSum) : '-',
      ceMaxSum > 0 || ceObtSum > 0 ? formatNum(ceObtSum) : '-',
      `${formatNum(student.totalObtainedMarks)} / ${formatNum(student.totalMaxMarks)}`,
      `${student.percentage.toFixed(2)}%`,
      student.result
    ]);

    // Reserve bottom 58mm on Page 1 for Result Summary (15mm) + Date + Signatures + Border margin
    const availableTableH = Math.max(40, pageH - 58 - y);
    const totalTableRows = bodyRows.length + 1;
    const targetRowH = availableTableH / totalTableRows;
    let tblFontSize = 8.4;
    let tblPad = 2.4;
    if (totalTableRows > 22) {
      tblFontSize = Math.max(5.4, Math.min(6.8, targetRowH * 1.12));
      tblPad = 0.65;
    } else if (totalTableRows > 15) {
      tblFontSize = 7.0;
      tblPad = 1.05;
    } else if (totalTableRows > 10) {
      tblFontSize = 7.8;
      tblPad = 1.6;
    }

    doc.autoTable({
      head: [['Sl', 'Subject', 'Exam Max', 'Exam (TE)', 'CE Max', 'CE', 'Total', '%', 'Status']],
      body: bodyRows,
      startY: y,
      margin: { left: margin, right: margin, bottom: 12 },
      theme: 'grid',
      styles: {
        fontSize: tblFontSize,
        cellPadding: tblPad,
        lineColor: [148, 163, 184],
        lineWidth: 0.25,
        textColor: [15, 23, 42]
      },
      headStyles: {
        fillColor: [234, 241, 251],
        textColor: [15, 41, 77],
        fontStyle: 'bold',
        halign: 'center'
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 9 },
        1: { halign: 'left', minCellWidth: 34 },
        2: { halign: 'right', cellWidth: 17 },
        3: { halign: 'right', cellWidth: 18 },
        4: { halign: 'right', cellWidth: 15 },
        5: { halign: 'right', cellWidth: 14 },
        6: { halign: 'right', cellWidth: 22, fontStyle: 'bold' },
        7: { halign: 'right', cellWidth: 15 },
        8: { halign: 'center', cellWidth: 24, fontStyle: 'bold' }
      },
      didParseCell: (data) => {
        if (data.section === 'body') {
          if (data.row.index === bodyRows.length - 1) {
            data.cell.styles.fillColor = [238, 244, 252];
            data.cell.styles.fontStyle = 'bold';
          }
          if (data.column.index === 3 && data.cell.raw === 'AB') {
            data.cell.styles.halign = 'center';
            data.cell.styles.textColor = [185, 28, 28];
            data.cell.styles.fontStyle = 'bold';
          }
          if ((data.column.index === 4 || data.column.index === 5) && data.cell.raw === '-') {
            data.cell.styles.halign = 'center';
          }
          if (data.column.index === 8) {
            data.cell.styles.textColor = data.cell.raw === 'Pass' ? [22, 101, 52] : [185, 28, 28];
          }
        }
      }
    });

    // Enforce strictly 1 page for Individual Student Result PDF
    while (doc.internal.getNumberOfPages() > 1) {
      doc.deletePage(doc.internal.getNumberOfPages());
    }
    doc.setPage(1);

    // Result Summary Strip (clamped cleanly inside Page 1)
    const tableEndY = doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 40;
    const sumY = Math.min(tableEndY + 6, pageH - 54);

    const boxW = (pageW - margin * 2) / 5;
    const summaryCells = [
      ['TOTAL MAX', formatNum(student.totalMaxMarks)],
      ['OBTAINED', formatNum(student.totalObtainedMarks)],
      ['PERCENTAGE', `${student.percentage.toFixed(2)}%`],
      ['GRADE', student.grade],
      ['RESULT', student.result.toUpperCase()]
    ];

    summaryCells.forEach(([lbl, val], i) => {
      const bx = margin + i * boxW;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(148, 163, 184);
      doc.rect(bx, sumY, boxW, 15, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(100, 116, 139);
      doc.text(lbl, bx + boxW / 2, sumY + 5, { align: 'center' });

      doc.setFontSize(10);
      if (i === 4) {
        doc.setTextColor(
          student.result === 'Pass' ? 22 : 185,
          student.result === 'Pass' ? 101 : 28,
          student.result === 'Pass' ? 52 : 28
        );
      } else {
        doc.setTextColor(15, 41, 77);
      }
      doc.text(val, bx + boxW / 2, sumY + 11.5, { align: 'center' });
    });

    // Date on Right Side (above Signatures)
    const dateY = sumY + 22;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 41, 77);
    doc.text(`Date: ${formatDisplayDate(getTodayISO())}`, pageW - margin, dateY, { align: 'right' });

    // 3 Signatures Below Date (Teacher, Parent, Principal)
    const signY = Math.min(Math.max(dateY + 15, pageH - 26), pageH - 21);
    doc.setDrawColor(71, 85, 105);
    doc.setLineWidth(0.35);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);

    // 1. Class Teacher's Signature
    doc.line(15, signY, 63, signY);
    doc.text("Class Teacher's Signature", 39, signY + 4.8, { align: 'center' });

    // 2. Parent's Signature
    doc.line(81, signY, 129, signY);
    doc.text("Parent's Signature", 105, signY + 4.8, { align: 'center' });

    // 3. Principal's Signature
    doc.line(147, signY, 195, signY);
    if (settings.principalName) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.text(settings.principalName, 171, signY + 4.2, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text("Principal's Signature", 171, signY + 8.4, { align: 'center' });
    } else {
      doc.text("Principal's Signature", 171, signY + 4.8, { align: 'center' });
    }

    const regFilePart = student.registerNumber ? `_${sanitizeFilePart(student.registerNumber)}` : '';
    const fileName = `${sanitizeFilePart(student.name)}${regFilePart}_Marklist.pdf`;
    doc.save(fileName);
    showToast(`Downloaded ${fileName}`, 'success');
  }

  /* ========================================================================
     11. Settings View
     ======================================================================== */

  function renderSettingsView() {
    const s = appData.settings;
    uiState.pendingLogoDataUrl = s.schoolLogo;

    dom.setSchoolName.value = s.schoolName;
    dom.setSchoolAddress.value = s.schoolAddress;
    dom.setSchoolContact.value = s.schoolContact || '';
    dom.setPrincipalName.value = s.principalName || '';
    dom.setAcademicYear.value = s.defaultAcademicYear;

    if (s.schoolLogo) {
      dom.setLogoPreview.src = s.schoolLogo;
      dom.setLogoPreview.classList.remove('hidden');
    } else {
      dom.setLogoPreview.removeAttribute('src');
      dom.setLogoPreview.classList.add('hidden');
    }

    dom.setPassMark.value = String(s.grading.passMark);
    dom.setMinSubjectMark.value = String(s.grading.minSubjectMark);
    dom.setEnforceSubjectPass.checked = Boolean(s.grading.enforceSubjectPass);
    dom.errSettingsGrading.textContent = '';

    renderSettingsGradingRows(s.grading.gradeScale);
  }

  function renderSettingsGradingRows(scale) {
    dom.settingsGradingTbody.innerHTML = '';
    scale.forEach((tier, idx) => {
      const tr = document.createElement('tr');
      const upper = idx === 0 ? '100%' : `${scale[idx - 1].min - 1}%`;
      tr.innerHTML = `
        <td><strong>${escapeHtml(tier.grade)}</strong></td>
        <td>
          <input type="number" class="set-grade-input" data-grade="${escapeHtml(tier.grade)}" min="1" max="100" step="1" value="${tier.min}" />
        </td>
        <td class="set-grade-range">${tier.min}% – ${upper}</td>
      `;
      dom.settingsGradingTbody.appendChild(tr);
    });

    const failTr = document.createElement('tr');
    failTr.innerHTML = `
      <td><strong>F</strong></td>
      <td><em>Auto</em></td>
      <td class="set-grade-range" id="set-fail-range">Below ${scale[scale.length - 1].min}%</td>
    `;
    dom.settingsGradingTbody.appendChild(failTr);

    dom.settingsGradingTbody.querySelectorAll('.set-grade-input').forEach((inp) => {
      inp.addEventListener('input', refreshSettingsGradeLabels);
    });
  }

  function refreshSettingsGradeLabels() {
    const inputs = Array.from(dom.settingsGradingTbody.querySelectorAll('.set-grade-input'));
    const ranges = Array.from(dom.settingsGradingTbody.querySelectorAll('.set-grade-range'));
    const vals = inputs.map((i) => Number(i.value));
    vals.forEach((v, idx) => {
      if (Number.isNaN(v)) {
        ranges[idx].textContent = '—';
        return;
      }
      const upper = idx === 0 ? '100%' : `${vals[idx - 1] - 1}%`;
      ranges[idx].textContent = `${v}% – ${upper}`;
    });
    const failRange = document.getElementById('set-fail-range');
    if (failRange) {
      const last = vals[vals.length - 1];
      failRange.textContent = Number.isNaN(last) ? '—' : `Below ${last}%`;
    }
  }

  function handleSettingsLogoUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.type)) {
      showToast('Please select a PNG, JPG, WEBP, or SVG image.', 'error');
      dom.setLogoInput.value = '';
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      showToast('Logo image must be 2 MB or smaller.', 'error');
      dom.setLogoInput.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawUrl = String(ev.target.result || '');
      const img = new Image();
      img.onload = () => {
        // Convert uploaded logo to PNG dataURL so jsPDF always embeds cleanly
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 160;
          canvas.height = img.naturalHeight || 160;
          canvas.getContext('2d').drawImage(img, 0, 0);
          uiState.pendingLogoDataUrl = canvas.toDataURL('image/png');
        } catch (err) {
          uiState.pendingLogoDataUrl = rawUrl;
        }
        dom.setLogoPreview.src = uiState.pendingLogoDataUrl;
        dom.setLogoPreview.classList.remove('hidden');
        showToast('Logo ready. Click Save Settings to apply.', 'info');
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  function handleSettingsSave(e) {
    e.preventDefault();
    const schoolName = dom.setSchoolName.value.trim();
    const schoolAddress = dom.setSchoolAddress.value.trim();
    const academicYear = dom.setAcademicYear.value.trim();

    if (!schoolName || !academicYear) {
      showToast('School Name and Default Academic Year are required.', 'error');
      return;
    }

    const passMark = Number(dom.setPassMark.value);
    const minSubMark = Number(dom.setMinSubjectMark.value);
    if (Number.isNaN(passMark) || passMark < 1 || passMark > 100) {
      dom.errSettingsGrading.textContent = 'Overall Pass Mark must be between 1 and 100.';
      return;
    }
    if (Number.isNaN(minSubMark) || minSubMark < 0 || minSubMark > 100) {
      dom.errSettingsGrading.textContent = 'Minimum Subject Pass % must be between 0 and 100.';
      return;
    }

    const inputs = Array.from(dom.settingsGradingTbody.querySelectorAll('.set-grade-input'));
    const nextScale = inputs.map((inp) => ({ grade: inp.dataset.grade, min: Number(inp.value) }));

    for (let i = 0; i < nextScale.length; i += 1) {
      if (Number.isNaN(nextScale[i].min) || nextScale[i].min < 1 || nextScale[i].min > 100) {
        dom.errSettingsGrading.textContent = `Grade ${nextScale[i].grade} minimum must be between 1 and 100.`;
        return;
      }
      if (i > 0 && nextScale[i].min >= nextScale[i - 1].min) {
        dom.errSettingsGrading.textContent = `Grade ${nextScale[i].grade} must be lower than ${nextScale[i - 1].grade}.`;
        return;
      }
    }

    dom.errSettingsGrading.textContent = '';

    appData.settings = {
      schoolName,
      schoolAddress,
      schoolContact: dom.setSchoolContact.value.trim(),
      principalName: dom.setPrincipalName.value.trim(),
      defaultAcademicYear: academicYear,
      schoolLogo: uiState.pendingLogoDataUrl !== null ? uiState.pendingLogoDataUrl : appData.settings.schoolLogo,
      grading: {
        passMark,
        minSubjectMark: minSubMark,
        enforceSubjectPass: dom.setEnforceSubjectPass.checked,
        gradeScale: nextScale
      }
    };

    recalculateAllStoredStudents();
    saveState();
    showToast('Settings saved and all student records recalculated.', 'success');
  }

  /* ========================================================================
     12. Backup & Restore + Demo Tools
     ======================================================================== */

  function renderBackupView() {
    const bytes = new Blob([JSON.stringify(appData)]).size;
    const kb = (bytes / 1024).toFixed(1);
    dom.backupStatsCopy.textContent = `Currently storing ${appData.students.length} student record(s) and ${appData.classes.length} class(es) (~${kb} KB in Local Storage).`;
  }

  function exportJsonBackup() {
    const payload = {
      app: 'StudentMarkManagementSystem',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: appData.settings,
      classes: appData.classes,
      students: appData.students
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-marklist-backup-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('JSON backup downloaded.', 'success');
  }

  function handleImportBackupClick() {
    const file = dom.importBackupFile.files && dom.importBackupFile.files[0];
    if (!file) {
      showToast('Please select a JSON backup file first.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target.result || ''));
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.students) || !Array.isArray(parsed.classes)) {
          throw new Error('Missing required backup structure (classes / students arrays).');
        }

        const mode = dom.importModeSelect.value;
        const incomingClasses = parsed.classes
          .filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string')
          .map((c, idx) => ({
            id: c.id,
            name: c.name.trim(),
            order: typeof c.order === 'number' ? c.order : idx + 1,
            subjects: normalizeClassSubjects(c.subjects)
          }));
        const incomingStudents = parsed.students.map((s) => normalizeAndRecalculateStudent(s)).filter(Boolean);

        if (incomingStudents.length === 0 && parsed.students.length > 0) {
          throw new Error('No valid student records found in backup file.');
        }

        const actionLabel = mode === 'replace' ? 'Replace All Data' : 'Merge Backup Data';
        const confirmMsg =
          mode === 'replace'
            ? `Replace ALL existing data with ${incomingStudents.length} student(s) and ${incomingClasses.length} class(es) from backup?`
            : `Merge ${incomingStudents.length} student(s) from backup? Duplicate students (matching ID or Register No + Class + Year + Exam) will be skipped.`;

        openConfirmModal(actionLabel, confirmMsg, () => {
          applyBackupRestore(parsed, incomingClasses, incomingStudents, mode);
        });
      } catch (err) {
        console.error('Backup parse error:', err);
        showToast(`Invalid backup file: ${err.message}`, 'error');
      }
    };
    reader.readAsText(file);
  }

  function applyBackupRestore(parsed, incomingClasses, incomingStudents, mode) {
    if (mode === 'replace') {
      if (parsed.settings && typeof parsed.settings === 'object') {
        const def = createDefaultSettings();
        appData.settings = {
          ...def,
          ...parsed.settings,
          grading: {
            ...def.grading,
            ...(parsed.settings.grading && typeof parsed.settings.grading === 'object' ? parsed.settings.grading : {})
          }
        };
      }
      appData.classes = incomingClasses.length > 0 ? incomingClasses : DEFAULT_CLASSES.map((c) => ({ ...c }));
      appData.students = incomingStudents;
      recalculateAllStoredStudents();
      saveState();
      dom.importBackupFile.value = '';
      renderBackupView();
      showToast(`Restored ${appData.students.length} student record(s).`, 'success');
      return;
    }

    // Merge mode: add missing classes & skip duplicate students
    const existingClassIds = new Set(appData.classes.map((c) => c.id));
    incomingClasses.forEach((cls) => {
      if (!existingClassIds.has(cls.id)) {
        appData.classes.push(cls);
        existingClassIds.add(cls.id);
      }
    });

    const getStudentCompositeKey = (s) => {
      const identity = s.registerNumber ? `reg:${s.registerNumber.toLowerCase()}` : `name:${s.name.toLowerCase()}`;
      return `${identity}|${s.classId}|${s.academicYear.toLowerCase()}|${s.examName.toLowerCase()}`;
    };

    const existingIds = new Set(appData.students.map((s) => s.id));
    const existingKeys = new Set(appData.students.map(getStudentCompositeKey));

    let addedCount = 0;
    let skippedCount = 0;

    incomingStudents.forEach((stu) => {
      const composite = getStudentCompositeKey(stu);
      if (existingIds.has(stu.id) || existingKeys.has(composite)) {
        skippedCount += 1;
        return;
      }
      appData.students.push(stu);
      existingIds.add(stu.id);
      existingKeys.add(composite);
      addedCount += 1;
    });

    saveState();
    dom.importBackupFile.value = '';
    renderBackupView();
    showToast(`Merged ${addedCount} student(s) (${skippedCount} duplicate skipped).`, 'success');
  }

  function handleLoadDemoData() {
    const year = appData.settings.defaultAcademicYear || getDefaultAcademicYear();
    const demoRecords = [
      {
        name: 'Aarav Sharma',
        registerNumber: 'REG-2026-101',
        classId: 'cls-10',
        division: 'A',
        academicYear: year,
        examName: 'Final Examination',
        subjects: [
          { name: 'English', maxMarks: 80, obtainedMarks: 70, ceMaxMarks: 20, ceObtainedMarks: 18 },
          { name: 'Mathematics', maxMarks: 80, obtainedMarks: 76, ceMaxMarks: 20, ceObtainedMarks: 19 },
          { name: 'Science', maxMarks: 80, obtainedMarks: 72, ceMaxMarks: 20, ceObtainedMarks: 19 },
          { name: 'Social Science', maxMarks: 80, obtainedMarks: 66, ceMaxMarks: 20, ceObtainedMarks: 18 }
        ]
      },
      {
        name: 'Diya Menon',
        registerNumber: 'REG-2026-102',
        classId: 'cls-10',
        division: 'A',
        academicYear: year,
        examName: 'Final Examination',
        subjects: [
          { name: 'English', maxMarks: 80, obtainedMarks: 62, ceMaxMarks: 20, ceObtainedMarks: 17 },
          { name: 'Mathematics', maxMarks: 80, obtainedMarks: 64, ceMaxMarks: 20, ceObtainedMarks: 18 },
          { name: 'Science', maxMarks: 80, obtainedMarks: 57, ceMaxMarks: 20, ceObtainedMarks: 17 },
          { name: 'Social Science', maxMarks: 80, obtainedMarks: 63, ceMaxMarks: 20, ceObtainedMarks: 18 },
          { name: 'Computer Science', maxMarks: 80, obtainedMarks: 75, ceMaxMarks: 20, ceObtainedMarks: 19 }
        ]
      },
      {
        name: 'Rohan Verma',
        registerNumber: 'REG-2026-103',
        classId: 'cls-10',
        division: 'A',
        academicYear: year,
        examName: 'Final Examination',
        subjects: [
          { name: 'English', maxMarks: 80, obtainedMarks: 48, ceMaxMarks: 20, ceObtainedMarks: 16 },
          { name: 'Mathematics', maxMarks: 80, obtainedMarks: 0, isAbsent: true, ceMaxMarks: 20, ceObtainedMarks: 15 },
          { name: 'Science', maxMarks: 80, obtainedMarks: 42, ceMaxMarks: 20, ceObtainedMarks: 16 },
          { name: 'Social Science', maxMarks: 80, obtainedMarks: 45, ceMaxMarks: 20, ceObtainedMarks: 16 }
        ]
      },
      {
        name: 'Ananya Iyer',
        registerNumber: 'REG-2026-201',
        classId: 'cls-8',
        division: '',
        academicYear: year,
        examName: 'Mid Term Examination',
        subjects: [
          { name: 'English', maxMarks: 80, obtainedMarks: 74, ceMaxMarks: 20, ceObtainedMarks: 18 },
          { name: 'Mathematics', maxMarks: 80, obtainedMarks: 70, ceMaxMarks: 20, ceObtainedMarks: 19 },
          { name: 'Science', maxMarks: 80, obtainedMarks: 72, ceMaxMarks: 20, ceObtainedMarks: 18 }
        ]
      }
    ];

    const getKey = (s) => {
      const idPart = s.registerNumber ? `reg:${s.registerNumber.toLowerCase()}` : `name:${s.name.toLowerCase()}`;
      return `${idPart}|${s.classId}|${s.academicYear.toLowerCase()}|${s.examName.toLowerCase()}`;
    };

    const existingKeys = new Set(appData.students.map(getKey));

    let added = 0;
    demoRecords.forEach((raw) => {
      const key = getKey(raw);
      if (existingKeys.has(key)) return;
      const normalized = normalizeAndRecalculateStudent({ ...raw, id: uid('stu') });
      if (normalized) {
        appData.students.push(normalized);
        existingKeys.add(key);
        added += 1;
      }
    });

    saveState();
    renderBackupView();
    showToast(added > 0 ? `Loaded ${added} demo student(s).` : 'Demo students already exist in storage.', 'success');
  }

  /* ========================================================================
     13. Utilities, Modals & Helpers
     ======================================================================== */

  function findStudentById(id) {
    return appData.students.find((s) => s.id === id) || null;
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function buildExamId(year, examName) {
    return `exm_${String(year || '').trim().toLowerCase()}_${String(examName || '').trim().toLowerCase()}`.replace(
      /[^a-z0-9_]+/g,
      '-'
    );
  }

  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  function formatNum(num) {
    const n = Number(num);
    if (Number.isNaN(n)) return '0';
    return Number.isInteger(n) ? String(n) : Number(n.toFixed(2)).toString();
  }

  function sanitizeFilePart(str) {
    return String(str || 'Document')
      .trim()
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_|_$/g, '');
  }

  function getTodayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getDefaultAcademicYear() {
    const d = new Date();
    const y = d.getFullYear();
    return d.getMonth() + 1 >= 4 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
  }

  function formatDisplayDate(iso) {
    if (!iso) return '—';
    const parts = String(iso).split('-');
    if (parts.length !== 3) return iso;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mIdx = Number(parts[1]) - 1;
    if (mIdx < 0 || mIdx > 11) return iso;
    return `${parts[2]} ${months[mIdx]} ${parts[0]}`;
  }

  function setFieldError(el, errId, msg) {
    el.classList.add('input-invalid');
    const target = document.getElementById(errId);
    if (target) target.textContent = msg;
  }

  function clearFieldError(el, errId) {
    el.classList.remove('input-invalid');
    const target = document.getElementById(errId);
    if (target) target.textContent = '';
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('hidden');
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('hidden');
  }

  function openConfirmModal(title, message, onConfirm) {
    dom.confirmTitle.textContent = title;
    dom.confirmMessage.textContent = message;
    uiState.confirmCallback = onConfirm;
    openModal('confirm-modal');
  }

  function showToast(message, variant = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${variant === 'success' ? 'toast-success' : variant === 'error' ? 'toast-error' : ''}`;
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
