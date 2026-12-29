import PDFDocument from 'pdfkit';
import prisma from '@/lib/prisma';
import fs from 'fs';
import path from 'path';
import { SITE_URL } from '@/lib/site';

// Format currency according to German locale (de-DE)
const formatPrice = (price: number) => {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(price);
};

// Format date in German (de-DE)
const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat('de-DE', { dateStyle: 'long' }).format(date);
};

const formatPaymentMethod = (method: string) => {
  switch (method?.toUpperCase()) {
    case 'BANK_TRANSFER':
      return 'Banküberweisung (Vorkasse)';
    case 'STRIPE':
      return 'Kredit- / Debitkarte (Stripe)';
    case 'PAYPAL':
      return 'PayPal';
    case 'SOFORT':
    case 'KLARNA':
      return 'Sofortüberweisung / Klarna';
    default:
      return method || 'Online-Zahlung';
  }
};

const formatOrderStatus = (status: string) => {
  switch (status?.toUpperCase()) {
    case 'PAID':
      return 'Bezahlt';
    case 'PROCESSING':
      return 'In Bearbeitung';
    case 'SHIPPED':
      return 'Versendet';
    case 'DELIVERED':
      return 'Zugestellt';
    case 'CANCELLED':
      return 'Storniert';
    case 'PENDING':
    default:
      return 'Ausstehend';
  }
};

async function loadLogoBuffer(remoteUrl?: string): Promise<Buffer | null> {
  // 1. Try remote logo (PNG/JPEG only — PDFKit does not natively embed WebP/SVG)
  if (remoteUrl && /^https?:\/\//i.test(remoteUrl) && !/\.svg(\?|$)/i.test(remoteUrl)) {
    try {
      // Force PNG format on Cloudinary URLs if WebP/auto was stored
      const fetchUrl = remoteUrl.includes('res.cloudinary.com')
        ? remoteUrl.replace('/upload/', '/upload/f_png,q_auto,w_400/')
        : remoteUrl;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(fetchUrl, { signal: controller.signal });
      clearTimeout(timeout);

      if (res.ok) {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('png') || contentType.includes('jpeg') || contentType.includes('jpg')) {
          const ab = await res.arrayBuffer();
          if (ab.byteLength > 0) return Buffer.from(ab);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch remote logo for PDF invoice, using local fallback:', err);
    }
  }

  // 2. Guaranteed local logo fallback (public/franke-logo.png first!)
  const candidatePaths = [
    path.join(process.cwd(), 'public', 'franke-logo.png'),
    path.join(process.cwd(), 'public', 'logo.png'),
    path.join(process.cwd(), 'public', 'logo.jpg'),
  ];
  for (const p of candidatePaths) {
    try {
      if (fs.existsSync(/*turbopackIgnore: true*/ p)) {
        return fs.readFileSync(/*turbopackIgnore: true*/ p);
      }
    } catch {}
  }

  return null;
}

export async function generateInvoicePDF(order: any): Promise<Buffer> {
  let storeName = process.env.NEXT_PUBLIC_STORE_NAME || 'Franke Fahrrad';
  let companyName = 'Franke Fahrrad';
  let companyAddress = 'Deutschland';
  let companyEmail = '';
  let vatRate = 19;
  let logoSetting = '';

  try {
    const settingsDb = await prisma.setting.findMany({
      where: {
        key: {
          in: [
            'HEADER_LOGO_IMAGE',
            'STYLE2_LOGO',
            'STORE_NAME',
            'NEXT_PUBLIC_STORE_NAME',
            'CONTACT_ADDRESS',
            'FOOTER_ADDRESS_1',
            'CONTACT_EMAIL_DISPLAY',
            'FOOTER_SUPPORT_EMAIL',
            'SMTP_USER',
            'DEFAULT_VAT_RATE',
          ],
        },
      },
    });
    const sMap = settingsDb.reduce((acc, s) => ({ ...acc, [s.key]: s.value }), {} as Record<string, string>);

    if (sMap.STORE_NAME && !/lenha|silva dias/i.test(sMap.STORE_NAME)) {
      storeName = sMap.STORE_NAME;
      companyName = sMap.STORE_NAME;
    } else if (sMap.NEXT_PUBLIC_STORE_NAME && !/lenha|silva dias/i.test(sMap.NEXT_PUBLIC_STORE_NAME)) {
      storeName = sMap.NEXT_PUBLIC_STORE_NAME;
      companyName = sMap.NEXT_PUBLIC_STORE_NAME;
    }

    const addr = sMap.CONTACT_ADDRESS || sMap.FOOTER_ADDRESS_1 || '';
    if (addr && !/cascais|braga|portugal|almosquia/i.test(addr)) {
      companyAddress = addr;
    }

    const email = sMap.CONTACT_EMAIL_DISPLAY || sMap.FOOTER_SUPPORT_EMAIL || sMap.SMTP_USER || '';
    if (email && !/lenhaecarvao|mystore\.com|cabeliminizenda/i.test(email)) {
      companyEmail = email;
    }

    if (sMap.DEFAULT_VAT_RATE && !isNaN(Number(sMap.DEFAULT_VAT_RATE))) {
      vatRate = Number(sMap.DEFAULT_VAT_RATE);
    }

    logoSetting = sMap['HEADER_LOGO_IMAGE'] || sMap['STYLE2_LOGO'] || '';
  } catch {
    // fallback to defaults
  }

  const logoBuffer = await loadLogoBuffer(logoSetting);
  const siteHost = SITE_URL.replace(/^https?:\/\//, '');

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      // Customer details extraction
      let customerName = 'Kunde';
      let customerEmail = order.user?.email || '';
      let customerPhone = '';
      let customerTaxId = '';
      let customerAddress = '';
      let shippingCost = 0;
      let shippingMethodName = '';

      if (order.destinationAddress) {
        try {
          const metadata =
            typeof order.destinationAddress === 'string'
              ? JSON.parse(order.destinationAddress)
              : order.destinationAddress;

          const billing = metadata?.billing || metadata?.shipping;
          if (billing) {
            customerName = `${billing.firstName || ''} ${billing.lastName || ''}`.trim() || customerName;
            customerEmail = billing.email || customerEmail;
            customerPhone = billing.phone || '';
            customerTaxId = billing.taxId || billing.vatNumber || billing.nif || metadata?.nif || '';
            const street = [billing.address1, billing.address2, billing.address].filter(Boolean).join(', ');
            const cityPostal = [billing.postalCode, billing.zipCode, billing.city].filter(Boolean).join(' ');
            customerAddress = [street, cityPostal, billing.country].filter(Boolean).join('\n').trim();
          }

          if (typeof metadata?.shippingCost === 'number') {
            shippingCost = metadata.shippingCost;
          }
          if (metadata?.shippingMethodName) {
            shippingMethodName = metadata.shippingMethodName;
          }
        } catch {
          // ignore
        }
      }

      generateHeader(doc, logoBuffer, storeName, companyName, companyAddress, companyEmail, siteHost);
      generateCustomerInformation(
        doc,
        order,
        customerName,
        customerEmail,
        customerPhone,
        customerTaxId,
        customerAddress
      );
      generateInvoiceTable(doc, order, shippingCost, shippingMethodName, vatRate);
      generateFooter(doc, storeName, companyEmail, siteHost);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

function generateHeader(
  doc: typeof PDFDocument,
  logoBuffer: Buffer | null,
  storeName: string,
  companyName: string,
  companyAddress: string,
  companyEmail: string,
  siteHost: string
) {
  // Sleek dark navy header band so the Franke Fahrrad logo pops crisply
  doc.save();
  doc.rect(0, 0, 595.28, 108).fill('#0F1B2A');
  doc.rect(0, 108, 595.28, 4).fill('#F28611');
  doc.restore();

  const headerTop = 26;

  if (logoBuffer) {
    try {
      doc.image(logoBuffer, 50, headerTop, { fit: [155, 56] });
    } catch {
      doc
        .fillColor('#F59E0B')
        .fontSize(20)
        .font('Helvetica-Bold')
        .text(storeName, 50, headerTop + 14);
    }
  } else {
    doc
      .fillColor('#F59E0B')
      .fontSize(20)
      .font('Helvetica-Bold')
      .text(storeName, 50, headerTop + 14);
  }

  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(20)
    .text('RECHNUNG', 220, headerTop, { align: 'right', width: 325 })
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor('#F59E0B')
    .text(companyName, 220, headerTop + 26, { align: 'right', width: 325 })
    .font('Helvetica')
    .fontSize(8.5)
    .fillColor('#CBD5E1')
    .text(companyAddress, 220, headerTop + 40, { align: 'right', width: 325 })
    .text(
      [companyEmail ? `E-Mail: ${companyEmail}` : '', siteHost].filter(Boolean).join('  |  '),
      220,
      headerTop + 53,
      { align: 'right', width: 325 }
    );
}

function generateCustomerInformation(
  doc: typeof PDFDocument,
  order: any,
  customerName: string,
  customerEmail: string,
  customerPhone: string,
  customerTaxId: string,
  customerAddress: string
) {
  doc
    .fillColor('#0F1B2A')
    .font('Helvetica-Bold')
    .fontSize(13)
    .text('Bestell- & Rechnungsdaten', 50, 134);

  generateHr(doc, 152);

  const infoTop = 164;

  // Left Column: Order metadata
  doc
    .fontSize(9)
    .font('Helvetica')
    .fillColor('#64748b')
    .text('Rechnungsnummer:', 50, infoTop)
    .font('Helvetica-Bold')
    .fillColor('#0F1B2A')
    .text(`FF-${order.id.slice(-6).toUpperCase()}`, 155, infoTop)

    .font('Helvetica')
    .fillColor('#64748b')
    .text('Rechnungsdatum:', 50, infoTop + 15)
    .font('Helvetica')
    .fillColor('#0F1B2A')
    .text(formatDate(new Date(order.createdAt)), 155, infoTop + 15)

    .font('Helvetica')
    .fillColor('#64748b')
    .text('Zahlungsart:', 50, infoTop + 30)
    .font('Helvetica')
    .fillColor('#0F1B2A')
    .text(formatPaymentMethod(order.paymentMethod), 155, infoTop + 30)

    .font('Helvetica')
    .fillColor('#64748b')
    .text('Status:', 50, infoTop + 45)
    .font('Helvetica-Bold')
    .fillColor('#0F1B2A')
    .text(formatOrderStatus(order.status), 155, infoTop + 45);

  // Right Column: Billing details
  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor('#0F1B2A')
    .text('Rechnungsadresse:', 330, infoTop)
    .font('Helvetica-Bold')
    .text(customerName, 330, infoTop + 15);

  let rightY = infoTop + 29;
  doc.font('Helvetica').fillColor('#334155');

  if (customerAddress) {
    doc.text(customerAddress, 330, rightY, { width: 215 });
    rightY += customerAddress.split('\n').length * 12 + 4;
  }
  if (customerEmail) {
    doc.text(`E-Mail: ${customerEmail}`, 330, rightY);
    rightY += 12;
  }
  if (customerPhone) {
    doc.text(`Tel.: ${customerPhone}`, 330, rightY);
    rightY += 12;
  }
  if (customerTaxId) {
    doc.text(`USt-IdNr.: ${customerTaxId}`, 330, rightY);
  }
}

function generateInvoiceTable(
  doc: typeof PDFDocument,
  order: any,
  shippingCost: number,
  shippingMethodName: string,
  vatRate: number
) {
  const tableTop = 265;

  // Table header background
  doc.save();
  doc.rect(50, tableTop - 6, 495, 22).fill('#F8FAFC');
  doc.restore();

  doc.font('Helvetica-Bold').fontSize(9).fillColor('#0F1B2A');
  generateTableRow(doc, tableTop, 'Artikel / Bezeichnung', 'Menge', 'Einzelpreis', 'Gesamt');
  generateHr(doc, tableTop + 16);

  let position = tableTop + 26;
  const items = order.items || [];
  let itemsSubtotal = 0;

  doc.font('Helvetica').fontSize(9).fillColor('#334155');
  for (const item of items) {
    const title = item.product?.title || item.title || 'Artikel';
    const qty = Number(item.quantity || 1);
    const unitPrice = Number(item.price || 0);
    const lineTotal = unitPrice * qty;
    itemsSubtotal += lineTotal;

    if (position > 690) {
      doc.addPage();
      position = 50;
    }

    generateTableRow(
      doc,
      position,
      title.length > 58 ? `${title.slice(0, 55)}...` : title,
      String(qty),
      formatPrice(unitPrice),
      formatPrice(lineTotal)
    );
    generateHr(doc, position + 18, '#E2E8F0');
    position += 26;
  }

  const totalAmount = Number(order.total || itemsSubtotal + shippingCost);
  const netAmount = totalAmount / (1 + vatRate / 100);
  const vatAmount = totalAmount - netAmount;

  position += 8;

  // Subtotal
  doc.font('Helvetica').fontSize(9).fillColor('#475569');
  generateSummaryRow(doc, position, 'Zwischensumme:', formatPrice(itemsSubtotal));
  position += 16;

  // Shipping
  const shipLabel = shippingMethodName ? `Versand (${shippingMethodName}):` : 'Versandkosten:';
  generateSummaryRow(doc, position, shipLabel, shippingCost > 0 ? formatPrice(shippingCost) : 'Kostenlos');
  position += 16;

  // VAT included
  generateSummaryRow(doc, position, `Enthaltene MwSt. (${vatRate} %):`, formatPrice(vatAmount));
  position += 20;

  // Grand Total box
  doc.save();
  doc.rect(325, position - 5, 220, 26).fill('#0F1B2A');
  doc.restore();

  doc.font('Helvetica-Bold').fontSize(11).fillColor('#FFFFFF');
  doc.text('Gesamtbetrag:', 335, position + 2, { width: 110 });
  doc.fillColor('#F59E0B').text(formatPrice(totalAmount), 445, position + 2, { width: 92, align: 'right' });
}

function generateFooter(doc: typeof PDFDocument, storeName: string, companyEmail: string, siteHost: string) {
  const footerY = 760;
  generateHr(doc, footerY - 10, '#E2E8F0');
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor('#64748b')
    .text(
      `Vielen Dank für Ihren Einkauf bei ${storeName}! Bei Fragen zu Ihrer Rechnung erreichen Sie uns jederzeit${companyEmail ? ` unter ${companyEmail}` : ''}.`,
      50,
      footerY,
      { align: 'center', width: 495 }
    )
    .text(`${storeName}  •  ${siteHost}`, 50, footerY + 14, { align: 'center', width: 495 });
}

function generateTableRow(
  doc: typeof PDFDocument,
  y: number,
  item: string,
  qty: string,
  unitPrice: string,
  lineTotal: string
) {
  doc
    .text(item, 55, y, { width: 270 })
    .text(qty, 330, y, { width: 45, align: 'right' })
    .text(unitPrice, 385, y, { width: 75, align: 'right' })
    .text(lineTotal, 465, y, { width: 75, align: 'right' });
}

function generateSummaryRow(doc: typeof PDFDocument, y: number, label: string, value: string) {
  doc
    .text(label, 330, y, { width: 135, align: 'right' })
    .text(value, 470, y, { width: 70, align: 'right' });
}

function generateHr(doc: typeof PDFDocument, y: number, color = '#CBD5E1') {
  doc.strokeColor(color).lineWidth(0.8).moveTo(50, y).lineTo(545, y).stroke();
}
