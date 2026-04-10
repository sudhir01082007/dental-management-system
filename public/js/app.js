document.addEventListener('DOMContentLoaded', () => {

    // --- Theme Toggling ---
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('dental_theme', newTheme);
        });
    }

    // --- Navigation (SPA feel) ---
    const navLinks = document.querySelectorAll('.nav-links a');
    const views = document.querySelectorAll('.view-section');
    const pageTitle = document.getElementById('pageTitle');

    const titles = {
        'view-dashboard': 'Dashboard Summary',
        'view-add-patient': 'Register Patient',
        'view-patients': 'Patients Directory',
        'view-appointments': 'Scheduled Appointments',
        'view-settings': 'System Settings'
    };

    function showView(targetId) {
        views.forEach(v => v.classList.remove('active'));
        document.getElementById(targetId).classList.add('active');
        
        navLinks.forEach(l => l.classList.remove('active'));
        document.querySelector(`.nav-links a[data-target="${targetId}"]`).classList.add('active');
        
        pageTitle.textContent = titles[targetId];

        // Refresh data based on view
        if (targetId === 'view-dashboard') loadDashboard();
        if (targetId === 'view-patients') loadPatients();
        if (targetId === 'view-appointments') loadAppointments();
    }

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.getAttribute('data-target');
            showView(target);
        });
    });

    // --- Logout ---
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await api.logout();
            window.location.href = '/';
        });
    }

    // --- Format Cursor/Currency ---
    const fCurrency = (val) => '$' + parseFloat(val).toFixed(2);
    const fDate = (val) => val ? new Date(val).toLocaleDateString() : 'N/A';

    // --- Dashboard Load ---
    async function loadDashboard() {
        const data = await api.getDashboardSummary();
        if (!data || data.error) return;

        document.getElementById('metricTotalPatients').textContent = data.totalPatients;
        document.getElementById('metricTotalIncome').textContent = fCurrency(data.totalIncome);
        document.getElementById('metricMonthlyIncome').textContent = fCurrency(data.monthlyIncome);
        document.getElementById('metricTodayAppts').textContent = data.todayAppointments;

        const tbody = document.getElementById('recentPatientsTable');
        tbody.innerHTML = '';
        if (data.recentPatients && data.recentPatients.length > 0) {
            data.recentPatients.forEach(p => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${p.name}</td>
                    <td>${p.diagnosis}</td>
                    <td>${fDate(p.visit_date)}</td>
                `;
                tbody.appendChild(tr);
            });
        }
    }

    // --- Patients Load ---
    async function loadPatients(date = '') {
        const data = await api.getPatients(date);
        const tbody = document.getElementById('patientsTableBody');
        tbody.innerHTML = '';
        if (!data || data.error) return;
        
        data.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${p.id}</td>
                <td>${p.name}</td>
                <td>${p.age} / ${p.gender.charAt(0)}</td>
                <td>${fDate(p.visit_date)}</td>
                <td>${fCurrency(p.payment_amount)}</td>
                <td>${p.diagnosis}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    const btnFilterPatients = document.getElementById('btnFilterPatients');
    if(btnFilterPatients) btnFilterPatients.addEventListener('click', () => {
        const d = document.getElementById('filterPatientDate').value;
        loadPatients(d);
    });

    const btnClearFilterPatients = document.getElementById('btnClearFilterPatients');
    if(btnClearFilterPatients) btnClearFilterPatients.addEventListener('click', () => {
        document.getElementById('filterPatientDate').value = '';
        loadPatients();
    });

    // --- Appointments Load ---
    async function loadAppointments(date = '') {
        const data = await api.getAppointments(date);
        const tbody = document.getElementById('apptsTableBody');
        tbody.innerHTML = '';
        if (!data || data.error) return;

        data.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${p.name}</td>
                <td>${fDate(p.appointment_date)}</td>
                <td>${p.diagnosis}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    const btnFilterAppts = document.getElementById('btnFilterAppts');
    if(btnFilterAppts) btnFilterAppts.addEventListener('click', () => {
        const d = document.getElementById('filterApptDate').value;
        loadAppointments(d);
    });

    const btnClearFilterAppts = document.getElementById('btnClearFilterAppts');
    if(btnClearFilterAppts) btnClearFilterAppts.addEventListener('click', () => {
        document.getElementById('filterApptDate').value = '';
        loadAppointments();
    });

    // --- Add Patient ---
    const addPatientForm = document.getElementById('addPatientForm');
    if (addPatientForm) {
        addPatientForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(addPatientForm);
            const data = Object.fromEntries(formData.entries());
            
            const msg = document.getElementById('addPatientMsg');
            msg.textContent = 'Saving...';
            msg.style.color = 'var(--text-color)';

            const res = await api.addPatient(data);
            if (res.error) {
                msg.textContent = res.error;
                msg.style.color = 'var(--danger-color)';
            } else {
                msg.textContent = 'Patient added successfully!';
                msg.style.color = 'green';
                addPatientForm.reset();
                loadDashboard(); // Refresh background data
            }
        });
    }

    // --- Settings / Update Creds ---
    const updateCredForm = document.getElementById('updateCredForm');
    if (updateCredForm) {
        updateCredForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(updateCredForm);
            const { currentPassword, newUsername, newPassword } = Object.fromEntries(formData.entries());
            
            const msg = document.getElementById('settingsMsg');
            const res = await api.updateCredentials(currentPassword, newUsername, newPassword);
            
            if (res.error) {
                msg.textContent = res.error;
                msg.style.color = 'var(--danger-color)';
            } else {
                msg.textContent = res.message;
                msg.style.color = 'green';
                updateCredForm.reset();
                setTimeout(() => window.location.href = '/', 2000);
            }
        });
    }

    // --- Export & Reset ---
    const btnExportReset = document.getElementById('btnExportReset');
    if (btnExportReset) {
        btnExportReset.addEventListener('click', async () => {
            if (confirm("Are you sure? This will download a PDF and CLEAR all patient records!")) {
                const success = await api.exportAndReset();
                if (success) {
                    alert("Export downloaded. Database has been reset.");
                    loadDashboard();
                    loadPatients();
                    loadAppointments();
                } else {
                    alert("Error exporting/resetting.");
                }
            }
        });
    }

    // Initial Load
    if (document.getElementById('view-dashboard')) {
        loadDashboard();
    }
});
