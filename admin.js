document.addEventListener('DOMContentLoaded', () => {

    // ===== UI Elements =====
    const loginScreen = document.getElementById('loginScreen');
    const adminDashboard = document.getElementById('adminDashboard');
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');
    const logoutBtn = document.getElementById('logoutBtn');
    
    // ===== Auth System =====
    const ADMIN_PASS = '365admin'; // Simple hardcoded password for static demo
    
    // Check if already logged in
    if (sessionStorage.getItem('adminLoggedIn') === 'true') {
        showDashboard();
    }
    
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const pass = document.getElementById('adminPassword').value;
        if (pass === ADMIN_PASS) {
            sessionStorage.setItem('adminLoggedIn', 'true');
            showDashboard();
        } else {
            loginError.textContent = 'Incorrect password. Try "365admin".';
        }
    });
    
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        sessionStorage.removeItem('adminLoggedIn');
        loginScreen.classList.remove('hidden');
        adminDashboard.classList.add('hidden');
        document.getElementById('adminPassword').value = '';
    });
    
    function showDashboard() {
        loginScreen.classList.add('hidden');
        adminDashboard.classList.remove('hidden');
        loadSettingsIntoForm();
        loadLeads();
    }
    
    // ===== Tabs navigation =====
    document.querySelectorAll('.sidebar-nav a[data-tab]').forEach(tabBtn => {
        tabBtn.addEventListener('click', (e) => {
            e.preventDefault();
            // Remove active classes
            document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(tc => tc.classList.remove('active'));
            
            // Add active to clicked target
            tabBtn.classList.add('active');
            const targetId = tabBtn.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');

            if(targetId === 'tab-responses') loadLeads();
        });
    });

    // ===== Settings Management =====
    
    // Populate form with current config (from config.js global)
    function loadSettingsIntoForm() {
        const conf = window.AppConfig; // defined in config.js
        if(!conf) return;

        document.getElementById('themeAccent').value = conf.themeAccent;
        document.getElementById('themeAccentColorPicker').value = conf.themeAccent;
        document.getElementById('siteTitle').value = conf.siteTitle;
        document.getElementById('heroTitle').value = conf.heroTitle;
        document.getElementById('heroSubtitle').value = conf.heroSubtitle;
        document.getElementById('offerOldPrice').value = conf.offerOldPrice;
        document.getElementById('offerNewPrice').value = conf.offerNewPrice;
        document.getElementById('offerDescription').value = conf.offerDescription;
        document.getElementById('contactPhone1').value = conf.contactPhone1;
        document.getElementById('contactPhone2').value = conf.contactPhone2;
        document.getElementById('contactPhone3').value = conf.contactPhone3;
        document.getElementById('contactAddress1').value = conf.contactAddress1;
        document.getElementById('contactAddress2').value = conf.contactAddress2;
        document.getElementById('logoUrl').value = conf.logoUrl;
        document.getElementById('heroImageUrl').value = conf.heroImageUrl;
        document.getElementById('googleSheetAppUrl').value = conf.googleSheetAppUrl || '';
    }

    // Sync color picker and text input
    document.getElementById('themeAccentColorPicker').addEventListener('input', (e) => {
        document.getElementById('themeAccent').value = e.target.value;
    });
    document.getElementById('themeAccent').addEventListener('input', (e) => {
        document.getElementById('themeAccentColorPicker').value = e.target.value;
    });

    // Save Settings
    document.getElementById('saveSettingsBtn').addEventListener('click', () => {
        const newConfig = {
            themeAccent: document.getElementById('themeAccent').value,
            siteTitle: document.getElementById('siteTitle').value,
            heroTitle: document.getElementById('heroTitle').value,
            heroSubtitle: document.getElementById('heroSubtitle').value,
            offerOldPrice: document.getElementById('offerOldPrice').value,
            offerNewPrice: document.getElementById('offerNewPrice').value,
            offerDescription: document.getElementById('offerDescription').value,
            contactPhone1: document.getElementById('contactPhone1').value,
            contactPhone2: document.getElementById('contactPhone2').value,
            contactPhone3: document.getElementById('contactPhone3').value,
            contactAddress1: document.getElementById('contactAddress1').value,
            contactAddress2: document.getElementById('contactAddress2').value,
            logoUrl: document.getElementById('logoUrl').value,
            heroImageUrl: document.getElementById('heroImageUrl').value,
            googleSheetAppUrl: document.getElementById('googleSheetAppUrl').value
        };

        // Save to localStorage
        localStorage.setItem('365Cars_Config', JSON.stringify(newConfig));
        
        // Show success msg
        const status = document.getElementById('saveStatus');
        status.textContent = 'Settings Saved successfully!';
        status.classList.add('show');
        setTimeout(() => {
            status.classList.remove('show');
        }, 3000);
    });

    // ===== Customer Responses Management =====
    let allLeads = []; // master list for search filtering

    document.getElementById('refreshLeadsBtn').addEventListener('click', loadLeads);
    document.getElementById('searchLeads').addEventListener('input', filterLeads);
    document.getElementById('exportCsvBtn').addEventListener('click', exportCSV);
    document.getElementById('clearAllLeadsBtn').addEventListener('click', () => {
        clearAllLeads();
    });

    // --- Event Delegation for Delete Buttons (set once) ---
    document.getElementById('leadsTableBody').addEventListener('click', function(e) {
        const deleteBtn = e.target.closest('.action-btn.delete');
        if (deleteBtn) {
            e.preventDefault();
            e.stopPropagation();
            const index = parseInt(deleteBtn.getAttribute('data-index'));
            if (!isNaN(index)) {
                deleteLead(index);
            }
        }
    });

    // --- Search / Filter ---
    function filterLeads() {
        const query = document.getElementById('searchLeads').value.toLowerCase().trim();
        if (!query) {
            renderLeadsTable(allLeads);
            return;
        }
        const filtered = allLeads.filter(l =>
            (l.name || '').toLowerCase().includes(query) ||
            (l.phone || '').toLowerCase().includes(query) ||
            (l.car || '').toLowerCase().includes(query) ||
            (l.message || '').toLowerCase().includes(query)
        );
        renderLeadsTable(filtered);
    }

    // --- Export CSV ---
    function exportCSV() {
        if (!allLeads || allLeads.length === 0) {
            alert('No responses to export.');
            return;
        }
        const headers = ['Date', 'Name', 'Phone', 'Car Model', 'Message'];
        const rows = allLeads.map(l => [
            l.date ? new Date(l.date).toLocaleString() : '',
            l.name || '',
            l.phone || '',
            l.car || '',
            (l.message || '').replace(/"/g, '""')
        ]);
        let csv = headers.join(',') + '\n';
        rows.forEach(r => {
            csv += r.map(v => `"${v}"`).join(',') + '\n';
        });
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `365cars_customer_responses_${new Date().toISOString().slice(0,10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    }

    // --- Clear All ---
    function clearAllLeads() {
        if (!confirm('Are you sure you want to delete ALL customer responses? This cannot be undone.')) return;
        localStorage.removeItem('365Cars_LocalLeads');
        allLeads = [];
        renderLeadsTable([]);
        updateStats([]);
    }

    // --- Delete Single Lead ---
    function deleteLead(index) {
        let localLeads = JSON.parse(localStorage.getItem('365Cars_LocalLeads') || '[]');
        // Sort same way as display to match index
        localLeads.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
        if (index < 0 || index >= localLeads.length) return;
        localLeads.splice(index, 1);
        localStorage.setItem('365Cars_LocalLeads', JSON.stringify(localLeads));
        allLeads = [...localLeads];
        renderLeadsTable(allLeads);
        updateStats(allLeads);
    }

    // --- Stats Calculation ---
    function updateStats(leads) {
        const total = leads.length;
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekStart = new Date(todayStart);
        weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Sunday of this week

        let today = 0, week = 0;
        const carSet = new Set();

        leads.forEach(l => {
            const d = l.date ? new Date(l.date) : null;
            if (d && d >= todayStart) today++;
            if (d && d >= weekStart) week++;
            if (l.car) carSet.add(l.car.toLowerCase().trim());
        });

        document.getElementById('statTotal').textContent = total;
        document.getElementById('statToday').textContent = today;
        document.getElementById('statWeek').textContent = week;
        document.getElementById('statUniqueCars').textContent = carSet.size;

        // Animate stat numbers
        document.querySelectorAll('.stat-value').forEach(el => {
            el.classList.add('animate-pop');
            setTimeout(() => el.classList.remove('animate-pop'), 400);
        });
    }

    // --- Load Leads ---
    async function loadLeads() {
        const tbody = document.getElementById('leadsTableBody');
        const conf = window.AppConfig || {};
        const url = document.getElementById('googleSheetAppUrl').value || conf.googleSheetAppUrl;

        if (!url || url.trim() === '') {
            document.getElementById('googleSheetWarning').classList.remove('hidden');
            const localLeads = JSON.parse(localStorage.getItem('365Cars_LocalLeads') || '[]');
            allLeads = localLeads;
            renderLeadsTable(localLeads);
            updateStats(localLeads);
            return;
        }

        document.getElementById('googleSheetWarning').classList.add('hidden');
        tbody.innerHTML = '<tr><td colspan="7" class="empty-msg">Fetching responses from Google Sheets... <i class="fa-solid fa-spinner fa-spin"></i></td></tr>';

        try {
            const response = await fetch(url + "?action=getLeads");
            const data = await response.json();

            if (data && data.length > 0) {
                allLeads = data;
                renderLeadsTable(data);
                updateStats(data);
            } else {
                allLeads = [];
                tbody.innerHTML = '<tr><td colspan="7" class="empty-msg">No customer responses found yet.</td></tr>';
                updateStats([]);
            }
        } catch (err) {
            console.error("Failed to fetch leads", err);
            const localLeads = JSON.parse(localStorage.getItem('365Cars_LocalLeads') || '[]');
            allLeads = localLeads;
            renderLeadsTable(localLeads);
            updateStats(localLeads);
        }
    }

    // --- Render Table ---
    function renderLeadsTable(leads) {
        const tbody = document.getElementById('leadsTableBody');

        if (!leads || leads.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-msg"><i class="fa-solid fa-inbox"></i> No customer responses found.</td></tr>';
            document.getElementById('tableCount').textContent = 'Showing 0 responses';
            return;
        }

        tbody.innerHTML = '';
        const sorted = [...leads].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

        sorted.forEach((lead, idx) => {
            const tr = document.createElement('tr');
            tr.classList.add('lead-row');
            tr.style.animationDelay = `${idx * 30}ms`;

            let dateStr = lead.date ? new Date(lead.date).toLocaleString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            }) : 'Just now';

            const isToday = lead.date && new Date(lead.date).toDateString() === new Date().toDateString();

            tr.innerHTML = `
                <td class="row-num">${idx + 1}</td>
                <td><span class="date-badge ${isToday ? 'today' : ''}">${dateStr}</span></td>
                <td><strong>${escapeHTML(lead.name || '-')}</strong></td>
                <td><a href="tel:${escapeHTML(lead.phone || '')}" class="phone-link"><i class="fa-solid fa-phone"></i> ${escapeHTML(lead.phone || '-')}</a></td>
                <td><span class="car-badge"><i class="fa-solid fa-car"></i> ${escapeHTML(lead.car || '-')}</span></td>
                <td class="msg-cell">${escapeHTML(lead.message || '-')}</td>
                <td>
                    <div class="actions-cell">
                        <a href="tel:${escapeHTML(lead.phone || '')}" class="action-btn call" title="Call Customer"><i class="fa-solid fa-phone"></i></a>
                        <button class="action-btn delete" title="Delete" data-index="${idx}"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        document.getElementById('tableCount').textContent = `Showing ${leads.length} response${leads.length !== 1 ? 's' : ''}`;
    }

    // Helper
    function escapeHTML(str) {
        if(!str) return '';
        return String(str).replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag])
        );
    }

    // ===== Mobile / Desktop Preview =====
    const mobilePreviewBtn = document.getElementById('mobilePreviewBtn');
    const desktopPreviewBtn = document.getElementById('desktopPreviewBtn');
    const mobilePreviewOverlay = document.getElementById('mobilePreviewOverlay');
    const closeMobilePreview = document.getElementById('closeMobilePreview');

    mobilePreviewBtn.addEventListener('click', () => {
        mobilePreviewOverlay.classList.remove('hidden');
        mobilePreviewBtn.classList.add('active');
        desktopPreviewBtn.classList.remove('active');
        // Refresh iframe
        const iframe = document.getElementById('mobilePreviewFrame');
        iframe.src = 'index.html?' + Date.now();
    });

    desktopPreviewBtn.addEventListener('click', () => {
        mobilePreviewOverlay.classList.add('hidden');
        desktopPreviewBtn.classList.add('active');
        mobilePreviewBtn.classList.remove('active');
    });

    closeMobilePreview.addEventListener('click', () => {
        mobilePreviewOverlay.classList.add('hidden');
        desktopPreviewBtn.classList.add('active');
        mobilePreviewBtn.classList.remove('active');
    });

    // Close on clicking overlay background
    mobilePreviewOverlay.addEventListener('click', (e) => {
        if (e.target === mobilePreviewOverlay) {
            mobilePreviewOverlay.classList.add('hidden');
            desktopPreviewBtn.classList.add('active');
            mobilePreviewBtn.classList.remove('active');
        }
    });
});
