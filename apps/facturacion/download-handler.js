// Sistema de descarga automática con formato personalizado
// y actualización de Excel

class DownloadHandler {
    constructor() {
        this.downloadPath = 'C:\\Users\\aleix\\Desktop\\es\\BUSSINES IDEAS\\01_ALEIXWORKS\\00_CONTABILITAT\\2026\\01_FACTURES\\FACTURES EMESES - B';
        this.excelPath = 'C:\\Users\\aleix\\Desktop\\es\\BUSSINES IDEAS\\01_ALEIXWORKS\\00_CONTABILITAT\\2026\\Llibre_Factures_Emeses_i_Rebudes_2026_-_ALEIX_PLANA_TORIBIO.ods';
    }
    
    // Generar nombre de archivo según formato
    generateFileName(invoiceData) {
        const number = invoiceData.number; // Ej: 0021T-26
        const client = invoiceData.client.name; // Ej: ALICANTE REAL ESTATE...
        const total = this.calculateTotal(invoiceData).toFixed(2); // Ej: 726,00
        
        // Formato: "0021T-26 @ ALICANTE REAL ESTATE COSTA BLANCA SPAIN, SL, 726,00"
        return `${number} @ ${client}, ${total.replace('.', ',')}`;
    }
    
    calculateTotal(invoiceData) {
        const subtotal = invoiceData.items.reduce((sum, item) => {
            return sum + (parseFloat(item.price) * parseInt(item.qty));
        }, 0);
        return subtotal * 1.21; // Con IVA
    }
    
    // Descargar PDF con nombre personalizado
    async downloadPDF(invoiceData, pdfBlob) {
        const fileName = this.generateFileName(invoiceData);
        
        // En navegador normal (sin File System Access API)
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
        
        // Guardar en Excel
        await this.updateExcel(invoiceData);
        
        return fileName;
    }
    
    // Actualizar Excel automáticamente
    async updateExcel(invoiceData) {
        // Obtener datos actuales del Excel
        const existingData = this.getExcelData();
        
        // Preparar nueva fila
        const newRow = this.prepareExcelRow(invoiceData);
        
        // Añadir a los datos
        existingData.push(newRow);
        
        // Guardar (esto requiere acceso al filesystem)
        this.saveExcelData(existingData);
        
        return true;
    }
    
    prepareExcelRow(invoiceData) {
        const date = new Date(invoiceData.date);
        const subtotal = invoiceData.items.reduce((sum, item) => {
            return sum + (parseFloat(item.price) * parseInt(item.qty));
        }, 0);
        const iva = subtotal * 0.21;
        const total = subtotal + iva;
        
        return {
            numero: invoiceData.number,
            fecha: date.toLocaleDateString('es-ES'),
            cliente: invoiceData.client.name,
            nif: invoiceData.client.nif,
            conceptos: invoiceData.items.map(i => i.desc).join(', '),
            baseImponible: subtotal.toFixed(2),
            iva: iva.toFixed(2),
            total: total.toFixed(2)
        };
    }
    
    getExcelData() {
        // Leer del localStorage
        return JSON.parse(localStorage.getItem('excelData') || '[]');
    }
    
    saveExcelData(data) {
        // Guardar en localStorage
        localStorage.setItem('excelData', JSON.stringify(data));
        
        // Generar CSV para exportar
        this.exportToCSV(data);
    }
    
    exportToCSV(data) {
        const headers = ['Número', 'Fecha', 'Cliente', 'NIF', 'Conceptos', 'Base Imponible', 'IVA', 'Total'];
        const csvContent = [
            headers.join(','),
            ...data.map(row => [
                row.numero,
                row.fecha,
                `"${row.cliente}"`,
                row.nif,
                `"${row.conceptos}"`,
                row.baseImponible,
                row.iva,
                row.total
            ].join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        return blob;
    }
    
    // Exportar Excel completo
    downloadExcel() {
        const data = this.getExcelData();
        const blob = this.exportToCSV(data);
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Llibre_Factures_Emeses_2026.csv';
        a.click();
        URL.revokeObjectURL(url);
    }
}

// Exportar para uso global
window.DownloadHandler = DownloadHandler;
