const api = {
    async request(url, options = {}) {
        options.headers = options.headers || {};
        options.headers['Content-Type'] = 'application/json';
        options.credentials = 'same-origin'; // To send cookies

        const response = await fetch(url, options);
        if (response.status === 401 && window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
            window.location.href = '/';
            return;
        }
        
        // Handle PDF download endpoint separately
        if (options.isDownload) {
            return response;
        }

        return response.json();
    },

    login(username, password) {
        return this.request('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
    },

    logout() {
        return this.request('/api/auth/logout', { method: 'POST' });
    },

    updateCredentials(currentPassword, newUsername, newPassword) {
        return this.request('/api/auth/update', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword, newUsername, newPassword })
        });
    },

    getDashboardSummary() {
        return this.request('/api/patients/dashboard-summary');
    },

    getPatients(date = '') {
        const url = date ? `/api/patients?date=${date}` : '/api/patients';
        return this.request(url);
    },

    getAppointments(date = '') {
        const url = date ? `/api/patients/appointments?date=${date}` : '/api/patients/appointments';
        return this.request(url);
    },

    addPatient(patientData) {
        return this.request('/api/patients', {
            method: 'POST',
            body: JSON.stringify(patientData)
        });
    },

    async exportAndReset() {
        // Trigger download
        const res = await this.request('/api/patients/export-reset', { isDownload: true });
        if (res && res.ok) {
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'patients_export.pdf';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            return true;
        }
        return false;
    }
};

window.api = api;
