// AleixWorks - Apple Design
// Simplificado y funcional

const apps = {
    facturacion: {
        name: 'Facturación',
        path: 'apps/facturacion/app.html'
    }
};

// Time & Date
function updateTime() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    document.getElementById('currentTime').textContent = `${hours}:${minutes}`;
    
    const options = { weekday: 'long', day: 'numeric', month: 'long' };
    const date = now.toLocaleDateString('es-ES', options);
    document.getElementById('currentDate').textContent = date.charAt(0).toUpperCase() + date.slice(1);
    
    // Greeting
    const hour = now.getHours();
    let greeting = 'Buenos días';
    if (hour >= 13 && hour < 20) greeting = 'Buenas tardes';
    if (hour >= 20 || hour < 6) greeting = 'Buenas noches';
    document.getElementById('greeting').textContent = greeting;
}

// Stats
function updateStats() {
    const invoices = JSON.parse(localStorage.getItem('invoices') || '[]');
    const clients = JSON.parse(localStorage.getItem('clients') || '[]');
    
    const now = new Date();
    const monthInvoices = invoices.filter(inv => {
        const d = new Date(inv.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    
    const revenue = monthInvoices.reduce((sum, inv) => {
        const total = inv.items.reduce((s, item) => 
            s + (parseFloat(item.price) * parseInt(item.qty)), 0
        );
        return sum + (total * 1.21);
    }, 0);
    
    animate('statInvoices', monthInvoices.length);
    animate('statRevenue', revenue.toFixed(2), '€');
    animate('statClients', clients.length);
    document.getElementById('statNext').textContent = getNextInvoice();
}

function animate(id, value, suffix = '') {
    const el = document.getElementById(id);
    let current = 0;
    const step = value / 30;
    const timer = setInterval(() => {
        current += step;
        if (current >= value) {
            el.textContent = value + suffix;
            clearInterval(timer);
        } else {
            el.textContent = Math.floor(current) + suffix;
        }
    }, 20);
}

function getNextInvoice() {
    const invoices = JSON.parse(localStorage.getItem('invoices') || '[]');
    const month = new Date().getMonth() + 1;
    const year = new Date().getFullYear().toString().slice(-2);
    const quarter = Math.ceil(month / 3);
    const q = `${quarter}T-${year}`;
    
    const qInvoices = invoices.filter(inv => inv.number.includes(q));
    if (qInvoices.length === 0) return `001${q}`;
    
    const nums = qInvoices.map(inv => {
        const m = inv.number.match(/^(\d+)/);
        return m ? parseInt(m[1]) : 0;
    });
    
    const next = (Math.max(...nums) + 1).toString().padStart(3, '0');
    return `${next}${q}`;
}

// Navigation
function showView(view) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    
    if (view === 'home') {
        document.getElementById('homeView').classList.add('active');
        document.querySelector('[data-view="home"]').classList.add('active');
    }
}

function openApp(appId) {
    const app = apps[appId];
    if (!app) return;
    
    document.getElementById('homeView').classList.remove('active');
    document.getElementById('appView').classList.add('active');
    document.getElementById('appTitle').textContent = app.name;
    document.getElementById('appIframe').src = app.path;
    
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelector(`[data-view="${appId}"]`).classList.add('active');
}

function closeApp() {
    document.getElementById('appView').classList.remove('active');
    document.getElementById('homeView').classList.add('active');
    document.getElementById('appIframe').src = '';
    
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelector('[data-view="home"]').classList.add('active');
    
    updateStats();
}

function reloadApp() {
    const iframe = document.getElementById('appIframe');
    iframe.src = iframe.src;
}

// Settings
function toggleSettings() {
    document.getElementById('settingsPanel').classList.toggle('active');
}

function toggleDark() {
    const isDark = document.getElementById('darkToggle').checked;
    if (isDark) {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
    } else {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
    }
}

function exportData() {
    const data = {
        invoices: JSON.parse(localStorage.getItem('invoices') || '[]'),
        clients: JSON.parse(localStorage.getItem('clients') || '[]'),
        date: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aleixworks-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    alert('✅ Datos exportados');
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = e => {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = event => {
            try {
                const data = JSON.parse(event.target.result);
                if (data.invoices) localStorage.setItem('invoices', JSON.stringify(data.invoices));
                if (data.clients) localStorage.setItem('clients', JSON.stringify(data.clients));
                alert('✅ Datos importados');
                updateStats();
            } catch {
                alert('❌ Archivo no válido');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function clearData() {
    if (confirm('⚠️ ¿Borrar todos los datos? No se puede deshacer.')) {
        localStorage.clear();
        alert('✅ Datos borrados');
        updateStats();
    }
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    updateTime();
    setInterval(updateTime, 1000);
    updateStats();
    
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.getElementById('darkToggle').checked = true;
    }
});

// Listen to app events
window.addEventListener('message', e => {
    if (e.data === 'invoices-updated' || e.data === 'clients-updated') {
        updateStats();
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        if (document.getElementById('settingsPanel').classList.contains('active')) {
            toggleSettings();
        } else if (document.getElementById('appView').classList.contains('active')) {
            closeApp();
        }
    }
});
