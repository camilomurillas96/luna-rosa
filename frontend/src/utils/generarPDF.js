import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logoUrl from '../assets/luna-rosa-.jpeg';

const formatearCOP = (valor) =>
  `$${Math.round(Number(valor) || 0).toLocaleString('es-CO')}`;

export const generarComprobantePDF = async (
  detalles,
  cliente,
  metodoPago,
  total,
  descuento = 0,
  isCotizacion = false,
  ventaId = null
) => {
  if (!detalles || detalles.length === 0) {
    alert('No hay productos para generar el comprobante.');
    return;
  }

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 15;

  // Convertir logo a base64 recortado en círculo para un acabado boutique
  const logoBase64 = await new Promise((resolve) => {
    const img = new Image();
    img.src = logoUrl;
    img.onload = () => {
      const size = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      const offsetX = (img.width - size) / 2;
      const offsetY = (img.height - size) / 2;
      ctx.drawImage(img, offsetX, offsetY, size, size, 0, 0, size, size);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(null);
  });

  // 1. Banner superior rosa pastel con línea dorada
  doc.setFillColor(255, 240, 246); // #fff0f6
  doc.rect(0, 0, pageWidth, 44, 'F');

  doc.setDrawColor(212, 175, 55); // Dorado suave #d4af37
  doc.setLineWidth(0.7);
  doc.line(0, 44, pageWidth, 44);

  // Logo circular con aro dorado
  if (logoBase64) {
    doc.setDrawColor(212, 175, 55);
    doc.setLineWidth(0.8);
    doc.circle(28, 22, 14.5, 'S');
    doc.addImage(logoBase64, 'PNG', 14, 8, 28, 28);
  }

  // Marca y subtítulo
  doc.setFont('times', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(214, 48, 116); // #d63074
  doc.text('Luna Rosa', 48, 21);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(150, 115, 130);
  doc.text('BY DT  ·  MAQUILLAJE & ACCESORIOS', 48, 28);

  // Badge derecho: FACTURA DE VENTA / COTIZACIÓN
  const badgeText = isCotizacion ? 'COTIZACIÓN' : 'FACTURA DE VENTA';
  const badgeWidth = isCotizacion ? 42 : 52;
  const badgeX = pageWidth - marginX - badgeWidth;

  if (isCotizacion) {
    doc.setFillColor(162, 110, 210); // Lila elegante para cotización
  } else {
    doc.setFillColor(232, 67, 147); // Rosa fuerte para factura
  }
  doc.roundedRect(badgeX, 12, badgeWidth, 9, 4.5, 4.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(badgeText, badgeX + badgeWidth / 2, 17.8, { align: 'center' });

  // Número de venta / fecha debajo del badge
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110, 95, 102);
  if (ventaId) {
    doc.setFont('helvetica', 'bold');
    doc.text(`Comprobante #${ventaId}`, pageWidth - marginX, 28, { align: 'right' });
    doc.setFont('helvetica', 'normal');
  }
  const fechaStr = `${new Date().toLocaleDateString('es-CO')} · ${new Date().toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
  doc.text(fechaStr, pageWidth - marginX, ventaId ? 34 : 29, { align: 'right' });

  // 2. Tarjeta de datos del cliente y pago
  const cardY = 52;
  const cardH = 22;
  doc.setFillColor(255, 249, 251);
  doc.setDrawColor(246, 208, 223);
  doc.setLineWidth(0.4);
  doc.roundedRect(marginX, cardY, pageWidth - marginX * 2, cardH, 3, 3, 'FD');

  // Columna izquierda: Cliente
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(214, 48, 116);
  doc.text('CLIENTE', marginX + 5, cardY + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(45, 34, 38);
  doc.text(cliente?.nombre || 'Consumidor Final', marginX + 5, cardY + 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(115, 100, 108);
  doc.text(cliente?.telefono ? `Tel: ${cliente.telefono}` : 'Sin teléfono registrado', marginX + 5, cardY + 18);

  // Divisor vertical suave
  const midX = pageWidth / 2 + 12;
  doc.setDrawColor(246, 208, 223);
  doc.line(midX - 6, cardY + 4, midX - 6, cardY + cardH - 4);

  // Columna derecha: Método de pago
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(214, 48, 116);
  doc.text('MÉTODO DE PAGO', midX, cardY + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(45, 34, 38);
  doc.text(metodoPago || 'Efectivo', midX, cardY + 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(115, 100, 108);
  doc.text(
    isCotizacion ? 'Precios sujetos a disponibilidad' : 'Gracias por tu compra',
    midX,
    cardY + 18
  );

  // 3. Tabla de productos (sin insumos ni costos internos)
  const tableColumn = ['Producto', 'Cant.', 'Precio Unit.', 'Subtotal'];
  const tableRows = [];
  let subtotalSinDescuento = 0;

  detalles.forEach((item) => {
    const sub = Number(item.subtotal) || 0;
    subtotalSinDescuento += sub;
    tableRows.push([
      item.productoNombre,
      String(item.cantidad),
      formatearCOP(item.precioUnitario),
      formatearCOP(sub),
    ]);
  });

  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: cardY + cardH + 8,
    margin: { left: marginX, right: marginX },
    theme: 'plain',
    headStyles: {
      fillColor: [232, 93, 153], // #e85d99
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 10,
      cellPadding: 4,
    },
    bodyStyles: {
      textColor: [55, 45, 50],
      fontSize: 9.8,
      cellPadding: 4,
      lineColor: [247, 224, 234],
      lineWidth: { bottom: 0.3 },
    },
    alternateRowStyles: {
      fillColor: [255, 249, 252],
    },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { halign: 'center', cellWidth: 20 },
      2: { halign: 'right', cellWidth: 34 },
      3: { halign: 'right', cellWidth: 34, fontStyle: 'bold' },
    },
  });

  // 4. Cuadro de Totales alineado a la derecha
  let currentY = (doc.lastAutoTable?.finalY || 110) + 8;
  const summaryW = 78;
  const summaryX = pageWidth - marginX - summaryW;

  if (descuento > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 90, 95);
    doc.text('Subtotal:', summaryX + 2, currentY + 4);
    doc.text(formatearCOP(subtotalSinDescuento), pageWidth - marginX - 2, currentY + 4, { align: 'right' });

    currentY += 7;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(214, 48, 116);
    doc.text('Bono / Descuento:', summaryX + 2, currentY + 4);
    doc.text(`-${formatearCOP(descuento)}`, pageWidth - marginX - 2, currentY + 4, { align: 'right' });
    currentY += 8;
  }

  // Barra destacada de TOTAL A PAGAR
  doc.setFillColor(255, 240, 246);
  doc.setDrawColor(232, 93, 153);
  doc.setLineWidth(0.5);
  doc.roundedRect(summaryX, currentY, summaryW, 13, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(120, 40, 75);
  doc.text('TOTAL A PAGAR', summaryX + 4, currentY + 8.3);

  doc.setFontSize(13);
  doc.setTextColor(214, 48, 116);
  doc.text(formatearCOP(total), pageWidth - marginX - 4, currentY + 8.5, { align: 'right' });

  // 5. Pie de página elegante
  const footerY = currentY + 26;
  doc.setDrawColor(235, 200, 215);
  doc.setLineWidth(0.3);
  doc.line(marginX, footerY, pageWidth - marginX, footerY);

  doc.setFont('times', 'italic');
  doc.setFontSize(12);
  doc.setTextColor(214, 48, 116);
  doc.text('¡Gracias por brillar con Luna Rosa by DT!', pageWidth / 2, footerY + 8, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(145, 130, 138);
  doc.text(
    isCotizacion
      ? 'Cotización informativa · Escríbenos para confirmar tu pedido'
      : 'Con cariño, tu tienda de maquillaje y accesorios',
    pageWidth / 2,
    footerY + 14,
    { align: 'center' }
  );

  const nombreClienteLimpio = (cliente?.nombre || 'Cliente').replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ ]/g, '').trim() || 'Cliente';
  const nombreArchivo = isCotizacion
    ? `Cotizacion_LunaRosa_${nombreClienteLimpio}.pdf`
    : `Factura_LunaRosa_${nombreClienteLimpio}.pdf`;
  doc.save(nombreArchivo);
};
