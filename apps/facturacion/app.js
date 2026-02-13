// Variables globales
let savedClients = JSON.parse(localStorage.getItem('clients') || '[]');
let savedInvoices = JSON.parse(localStorage.getItem('invoices') || '[]');
let editingClientIndex = null;

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('invoiceDate').valueAsDate = new Date();
    document.getElementById('invoiceNumber').value = getNextInvoiceNumber();
    loadClients();
    updateDashboard();
    generatePreview();
    
    document.getElementById('clientSelect').addEventListener('change', function() {
        if (this.value !== '') {
            const client = savedClients[this.value];
            document.getElementById('clientName').value = client.name;
            document.getElementById('clientNif').value = client.nif;
            document.getElementById('clientAddress').value = client.address;
            generatePreview();
        }
    });
});

// Obtener el trimestre actual
function getCurrentQuarter() {
    const month = new Date().getMonth() + 1;
    const year = new Date().getFullYear().toString().slice(-2);
    const quarter = Math.ceil(month / 3);
    return `${quarter}T-${year}`;
}

// Obtener el siguiente número de factura
function getNextInvoiceNumber() {
    const currentQuarter = getCurrentQuarter();
    const quarterInvoices = savedInvoices.filter(inv => inv.number.includes(currentQuarter));
    
    if (quarterInvoices.length === 0) {
        return `001${currentQuarter}`;
    }
    
    const numbers = quarterInvoices.map(inv => {
        const match = inv.number.match(/^(\d+)/);
        return match ? parseInt(match[1]) : 0;
    });
    
    const maxNumber = Math.max(...numbers);
    const nextNumber = (maxNumber + 1).toString().padStart(3, '0');
    
    return `${nextNumber}${currentQuarter}`;
}

// Navegación entre vistas
function showView(viewName) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    
    document.getElementById(viewName).classList.add('active');
    event.target.classList.add('active');

    if (viewName === 'dashboard') {
        updateDashboard();
    } else if (viewName === 'clients') {
        loadClientsList();
    } else if (viewName === 'invoice') {
        generatePreview();
    }
}

// Dashboard
function updateDashboard() {
    const currentQuarter = getCurrentQuarter();
    const quarterInvoices = savedInvoices.filter(inv => inv.number.includes(currentQuarter));
    
    const totalAmount = savedInvoices.reduce((sum, inv) => {
        const invTotal = inv.items.reduce((s, item) => s + (parseFloat(item.price) * parseInt(item.qty)), 0);
        return sum + (invTotal * 1.21);
    }, 0);

    document.getElementById('statInvoicesQuarter').textContent = quarterInvoices.length;
    document.getElementById('statTotalAmount').textContent = totalAmount.toFixed(2) + '€';
    document.getElementById('statClients').textContent = savedClients.length;
    document.getElementById('statNextInvoice').textContent = getNextInvoiceNumber();

    loadInvoicesTable();
}

function loadInvoicesTable() {
    const tbody = document.getElementById('invoicesTableBody');
    
    if (savedInvoices.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5">
                    <div class="empty-state">
                        <div class="empty-state-icon">📄</div>
                        <div>No hay facturas todavía</div>
                        <div style="font-size: 13px; margin-top: 8px;">Crea tu primera factura</div>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = savedInvoices.slice(0, 10).map((inv, index) => {
        const total = inv.items.reduce((sum, item) => sum + (parseFloat(item.price) * parseInt(item.qty)), 0) * 1.21;
        const date = new Date(inv.date).toLocaleDateString('es-ES');
        
        return `
            <tr onclick="loadInvoice(${index})">
                <td><span class="invoice-number">${inv.number}</span></td>
                <td>${inv.client.name}</td>
                <td>${date}</td>
                <td class="amount">${total.toFixed(2)}€</td>
                <td>
                    <button class="btn btn-secondary btn-small" onclick="event.stopPropagation(); downloadInvoicePDF(${index})">📥</button>
                </td>
            </tr>
        `;
    }).join('');
}

// Gestión de clientes
function loadClients() {
    const select = document.getElementById('clientSelect');
    select.innerHTML = '<option value="">Selecciona un cliente...</option>';
    
    savedClients.forEach((client, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = client.name;
        select.appendChild(option);
    });
}

function loadClientsList() {
    const container = document.getElementById('clientsList');
    
    if (savedClients.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">👥</div>
                <div>No hay clientes guardados</div>
                <div style="font-size: 13px; margin-top: 8px;">Añade tu primer cliente</div>
            </div>
        `;
        return;
    }

    container.innerHTML = savedClients.map((client, index) => `
        <div class="client-card">
            <div class="client-info">
                <h3>${client.name}</h3>
                <p><strong>NIF:</strong> ${client.nif}</p>
                <p>${client.address.replace(/\n/g, ', ')}</p>
                ${client.email ? `<p>📧 ${client.email}</p>` : ''}
                ${client.phone ? `<p>📞 ${client.phone}</p>` : ''}
            </div>
            <div class="client-actions">
                <button class="btn btn-secondary btn-small" onclick="editClient(${index})">✏️</button>
                <button class="btn btn-danger btn-small" onclick="deleteClient(${index})">🗑️</button>
            </div>
        </div>
    `).join('');
}

function openClientModal(index = null) {
    editingClientIndex = index;
    
    if (index !== null) {
        const client = savedClients[index];
        document.getElementById('modalClientName').value = client.name;
        document.getElementById('modalClientNif').value = client.nif;
        document.getElementById('modalClientAddress').value = client.address;
        document.getElementById('modalClientEmail').value = client.email || '';
        document.getElementById('modalClientPhone').value = client.phone || '';
    } else {
        document.getElementById('modalClientName').value = '';
        document.getElementById('modalClientNif').value = '';
        document.getElementById('modalClientAddress').value = '';
        document.getElementById('modalClientEmail').value = '';
        document.getElementById('modalClientPhone').value = '';
    }
    
    document.getElementById('clientModal').classList.add('active');
}

function closeClientModal() {
    document.getElementById('clientModal').classList.remove('active');
    editingClientIndex = null;
}

function saveClientFromModal() {
    const client = {
        name: document.getElementById('modalClientName').value,
        nif: document.getElementById('modalClientNif').value,
        address: document.getElementById('modalClientAddress').value,
        email: document.getElementById('modalClientEmail').value,
        phone: document.getElementById('modalClientPhone').value
    };

    if (!client.name || !client.nif) {
        alert('⚠️ Por favor, completa al menos el nombre y NIF del cliente');
        return;
    }

    if (editingClientIndex !== null) {
        savedClients[editingClientIndex] = client;
    } else {
        savedClients.push(client);
    }

    localStorage.setItem('clients', JSON.stringify(savedClients));
    loadClients();
    loadClientsList();
    closeClientModal();
    alert('✅ Cliente guardado correctamente');
}

function editClient(index) {
    openClientModal(index);
}

function deleteClient(index) {
    if (confirm('¿Estás seguro de eliminar este cliente?')) {
        savedClients.splice(index, 1);
        localStorage.setItem('clients', JSON.stringify(savedClients));
        loadClientsList();
        loadClients();
    }
}

// Gestión de facturas
function newInvoice() {
    document.getElementById('invoiceNumber').value = getNextInvoiceNumber();
    document.getElementById('invoiceDate').valueAsDate = new Date();
    document.getElementById('clientName').value = '';
    document.getElementById('clientNif').value = '';
    document.getElementById('clientAddress').value = '';
    document.getElementById('clientSelect').value = '';
    
    const container = document.getElementById('itemsContainer');
    container.innerHTML = `
        <div class="item-row">
            <input type="text" placeholder="Descripción" class="item-desc">
            <input type="number" placeholder="Precio" class="item-price" step="0.01">
            <input type="number" placeholder="Cant." class="item-qty" value="1">
            <button class="btn btn-secondary btn-small" onclick="removeItem(this)">🗑️</button>
        </div>
    `;
    
    generatePreview();
}

function addItem() {
    const container = document.getElementById('itemsContainer');
    const itemRow = document.createElement('div');
    itemRow.className = 'item-row';
    itemRow.innerHTML = `
        <input type="text" placeholder="Descripción" class="item-desc">
        <input type="number" placeholder="Precio" class="item-price" step="0.01">
        <input type="number" placeholder="Cant." class="item-qty" value="1">
        <button class="btn btn-secondary btn-small" onclick="removeItem(this)">🗑️</button>
    `;
    container.appendChild(itemRow);
}

function removeItem(btn) {
    if (document.querySelectorAll('.item-row').length > 1) {
        btn.parentElement.remove();
        generatePreview();
    }
}

function generatePreview() {
    const invoiceNumber = document.getElementById('invoiceNumber').value;
    const invoiceDate = new Date(document.getElementById('invoiceDate').value);
    const clientName = document.getElementById('clientName').value;
    const clientNif = document.getElementById('clientNif').value;
    const clientAddress = document.getElementById('clientAddress').value;

    const items = [];
    document.querySelectorAll('.item-row').forEach(row => {
        const desc = row.querySelector('.item-desc').value;
        const price = parseFloat(row.querySelector('.item-price').value) || 0;
        const qty = parseInt(row.querySelector('.item-qty').value) || 1;
        if (desc) {
            items.push({ desc, price, qty, total: price * qty });
        }
    });

    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const iva = subtotal * 0.21;
    const total = subtotal + iva;

    const dateStr = invoiceDate.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });

    const itemsHTML = items.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${item.desc}</td>
            <td>${item.price.toFixed(2)}€</td>
            <td>${item.qty}</td>
            <td>${item.total.toFixed(2)}€</td>
        </tr>
    `).join('');

    document.getElementById('invoicePreview').innerHTML = `
        <div class="invoice-header">
            <div class="logo-section">
                <img src="logo.png" class="logo-image" alt="AleixWorks">
            </div>
            <div class="invoice-title-section">
                <div class="invoice-label">FACTURA</div>
                <div class="invoice-number">Nº ${invoiceNumber}</div>
            </div>
        </div>

        <div class="invoice-info">
            <div class="client-info">
                <div class="info-label">Cliente</div>
                <div class="info-content">
                    <div class="company-name">${clientName}</div>
                    <div>${clientNif}</div>
                    <div style="white-space: pre-line; margin-top: 8px;">${clientAddress}</div>
                </div>
            </div>
            <div class="company-info">
                <div class="info-content">
                    <div>Aleix Plana Toribio</div>
                    <div>79282566W</div>
                    <div>Avinguda Vallfloriada, 55</div>
                    <div>08461 – Sant Esteve de Palautordera</div>
                </div>
                <div class="invoice-date">Fecha: ${dateStr}</div>
                <div class="payment-info">Datos de pago</div>
                <div class="iban">IBAN: ES84 2100 4685 6101 0010 8617</div>
            </div>
        </div>

        <table class="invoice-table">
            <thead>
                <tr>
                    <th>#</th>
                    <th>Descripción</th>
                    <th>Precio</th>
                    <th>Cantidad</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>
                ${itemsHTML}
            </tbody>
        </table>

        <div class="totals-section">
            <div class="totals-row subtotal">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}€</span>
            </div>
            <div class="totals-row iva">
                <span>IVA</span>
                <span>21%</span>
                <span>${iva.toFixed(2)}€</span>
            </div>
            <div class="totals-row total">
                <span>TOTAL</span>
                <span>${total.toFixed(2)}€</span>
            </div>
        </div>

        <div class="invoice-footer">
            <div class="contact-info">
                <div>contacto@aleixworks.com</div>
                <div>646 30 99 15</div>
                <div>@aleixworks</div>
            </div>
            <div class="footer-note">
                *Incluye desplazamiento y<br>dietas necesarias.
            </div>
        </div>

        <div class="company-tag">AleixWorks</div>
    `;
}

async function downloadPDF() {
    const { jsPDF } = window.jspdf;
    const invoice = document.getElementById('invoicePreview');
    
    // Capturar como imagen
    const canvas = await html2canvas(invoice, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeight);
    
    // Preparar datos de la factura
    const invoiceData = {
        number: document.getElementById('invoiceNumber').value,
        date: document.getElementById('invoiceDate').value,
        client: {
            name: document.getElementById('clientName').value,
            nif: document.getElementById('clientNif').value,
            address: document.getElementById('clientAddress').value
        },
        items: []
    };
    
    // Obtener conceptos
    document.querySelectorAll('.item-row').forEach(row => {
        const desc = row.querySelector('.item-desc').value;
        const price = row.querySelector('.item-price').value;
        const qty = row.querySelector('.item-qty').value;
        if (desc) {
            invoiceData.items.push({ desc, price, qty });
        }
    });
    
    // Calcular total
    const subtotal = invoiceData.items.reduce((sum, item) => {
        return sum + (parseFloat(item.price) * parseInt(item.qty));
    }, 0);
    const total = (subtotal * 1.21).toFixed(2);
    
    // Formato personalizado: "0021T-26 @ CLIENTE, 726,00"
    const fileName = `${invoiceData.number} @ ${invoiceData.client.name}, ${total.replace('.', ',')}`;
    
    // Descargar PDF
    pdf.save(`${fileName}.pdf`);
    
    // Actualizar Excel en localStorage
    updateExcelData(invoiceData);
    
    // Mostrar notificación
    showNotification(`✅ Factura descargada: ${fileName}.pdf`);
}

function updateExcelData(invoiceData) {
    const excelData = JSON.parse(localStorage.getItem('excelData') || '[]');
    
    const date = new Date(invoiceData.date);
    const subtotal = invoiceData.items.reduce((sum, item) => {
        return sum + (parseFloat(item.price) * parseInt(item.qty));
    }, 0);
    const iva = subtotal * 0.21;
    const total = subtotal + iva;
    
    const newRow = {
        numero: invoiceData.number,
        fecha: date.toLocaleDateString('es-ES'),
        cliente: invoiceData.client.name,
        nif: invoiceData.client.nif,
        direccion: invoiceData.client.address,
        conceptos: invoiceData.items.map(i => i.desc).join(', '),
        baseImponible: subtotal.toFixed(2),
        iva: iva.toFixed(2),
        total: total.toFixed(2),
        timestamp: new Date().toISOString()
    };
    
    excelData.push(newRow);
    localStorage.setItem('excelData', JSON.stringify(excelData));
}

function showNotification(message) {
    // Crear notificación temporal
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        background: #10b981;
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        font-weight: 600;
        font-size: 14px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function saveInvoice() {
    const invoiceData = {
        number: document.getElementById('invoiceNumber').value,
        date: document.getElementById('invoiceDate').value,
        client: {
            name: document.getElementById('clientName').value,
            nif: document.getElementById('clientNif').value,
            address: document.getElementById('clientAddress').value
        },
        items: []
    };

    document.querySelectorAll('.item-row').forEach(row => {
        const desc = row.querySelector('.item-desc').value;
        const price = row.querySelector('.item-price').value;
        const qty = row.querySelector('.item-qty').value;
        if (desc) {
            invoiceData.items.push({ desc, price, qty });
        }
    });

    savedInvoices.unshift(invoiceData);
    localStorage.setItem('invoices', JSON.stringify(savedInvoices));
    
    alert('✅ Factura guardada correctamente');
    
    // Preparar la siguiente factura
    document.getElementById('invoiceNumber').value = getNextInvoiceNumber();
}

function loadInvoice(index) {
    showView('invoice');
    const inv = savedInvoices[index];
    document.getElementById('invoiceNumber').value = inv.number;
    document.getElementById('invoiceDate').value = inv.date;
    document.getElementById('clientName').value = inv.client.name;
    document.getElementById('clientNif').value = inv.client.nif;
    document.getElementById('clientAddress').value = inv.client.address;
    document.getElementById('clientSelect').value = '';

    const container = document.getElementById('itemsContainer');
    container.innerHTML = '';
    
    inv.items.forEach(item => {
        const itemRow = document.createElement('div');
        itemRow.className = 'item-row';
        itemRow.innerHTML = `
            <input type="text" placeholder="Descripción" class="item-desc" value="${item.desc}">
            <input type="number" placeholder="Precio" class="item-price" step="0.01" value="${item.price}">
            <input type="number" placeholder="Cant." class="item-qty" value="${item.qty}">
            <button class="btn btn-secondary btn-small" onclick="removeItem(this)">🗑️</button>
        `;
        container.appendChild(itemRow);
    });

    generatePreview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function downloadInvoicePDF(index) {
    loadInvoice(index);
    setTimeout(downloadPDF, 500);
}

// Exportar datos a Excel/CSV
function exportExcelData() {
    const excelData = JSON.parse(localStorage.getItem('excelData') || '[]');
    
    if (excelData.length === 0) {
        alert('⚠️ No hay datos para exportar');
        return;
    }
    
    // Crear CSV con formato español
    const headers = ['Número', 'Fecha', 'Cliente', 'NIF', 'Dirección', 'Conceptos', 'Base Imponible', 'IVA (21%)', 'Total'];
    const csvContent = [
        headers.join(';'),
        ...excelData.map(row => [
            row.numero,
            row.fecha,
            `"${row.cliente}"`,
            row.nif,
            `"${row.direccion.replace(/\n/g, ' ')}"`,
            `"${row.conceptos}"`,
            row.baseImponible.replace('.', ','),
            row.iva.replace('.', ','),
            row.total.replace('.', ',')
        ].join(';'))
    ].join('\n');
    
    // Descargar
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Llibre_Factures_Emeses_${new Date().getFullYear()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    showNotification('✅ Excel exportado correctamente');
}

// Agregar botón de exportar Excel en el dashboard
if (!document.getElementById('exportExcelBtn')) {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(400px); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(400px); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
}
