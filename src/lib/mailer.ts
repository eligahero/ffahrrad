import nodemailer from 'nodemailer';
import prisma from '@/lib/prisma';
import { SITE_URL } from '@/lib/site';

// HTML escape utility to prevent XSS in email templates
function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Fetch SMTP settings and store branding from DB
async function getTransporter() {
  const settingsDb = await prisma.setting.findMany({
    where: {
      key: {
        in: [
          'SMTP_HOST',
          'SMTP_PORT',
          'SMTP_USER',
          'SMTP_PASS',
          'SMTP_FROM',
          'HEADER_LOGO_IMAGE',
          'STYLE2_LOGO',
          'STORE_NAME',
          'NEXT_PUBLIC_STORE_NAME',
          'CONTACT_ADDRESS',
          'FOOTER_ADDRESS_1',
          'CONTACT_EMAIL_DISPLAY',
          'FOOTER_SUPPORT_EMAIL',
          'BANK_ACCOUNT_HOLDER',
          'BANK_IBAN',
          'BANK_BIC',
          'BANK_NAME',
        ],
      },
    },
  });

  const settings = settingsDb.reduce((acc, s) => ({ ...acc, [s.key]: s.value }), {} as Record<string, string>);

  if (!settings.SMTP_HOST || !settings.SMTP_USER || !settings.SMTP_PASS) {
    throw new Error('SMTP-Konfiguration in der Datenbank nicht gefunden.');
  }

  const transporter = nodemailer.createTransport({
    host: settings.SMTP_HOST,
    port: parseInt(settings.SMTP_PORT || '587', 10),
    secure: settings.SMTP_PORT === '465',
    auth: {
      user: settings.SMTP_USER,
      pass: settings.SMTP_PASS,
    },
  });

  const rawName = settings.STORE_NAME || settings.NEXT_PUBLIC_STORE_NAME || process.env.NEXT_PUBLIC_STORE_NAME || 'Franke Fahrrad';
  const storeName = /lenha|silva dias/i.test(rawName) ? 'Franke Fahrrad' : rawName;

  const rawEmail = settings.CONTACT_EMAIL_DISPLAY || settings.FOOTER_SUPPORT_EMAIL || settings.SMTP_USER || '';
  const storeEmail = /lenhaecarvao|mystore\.com|cabeliminizenda/i.test(rawEmail) ? settings.SMTP_USER || '' : rawEmail;

  const rawAddress = settings.CONTACT_ADDRESS || settings.FOOTER_ADDRESS_1 || '';
  const storeAddress = /cascais|braga|portugal|almosquia/i.test(rawAddress) ? 'Deutschland' : rawAddress;

  const rawLogo = settings.HEADER_LOGO_IMAGE || settings.STYLE2_LOGO || '';
  const logo = rawLogo && /^https?:\/\//i.test(rawLogo) ? rawLogo : `${SITE_URL}/franke-logo.png`;

  return {
    transporter,
    from: settings.SMTP_FROM || `"${storeName}" <${settings.SMTP_USER}>`,
    logo,
    storeName,
    storeEmail,
    storeAddress,
    bank: {
      holder: settings.BANK_ACCOUNT_HOLDER || storeName,
      iban: settings.BANK_IBAN || '',
      bic: settings.BANK_BIC || '',
      bankName: settings.BANK_NAME || '',
    },
  };
}

// General email sender
export async function sendEmail({
  to,
  subject,
  html,
  attachments,
  replyTo,
}: {
  to: string;
  subject: string;
  html: string;
  attachments?: any[];
  replyTo?: string;
}) {
  try {
    const { transporter, from } = await getTransporter();
    const info = await transporter.sendMail({
      from,
      to,
      replyTo,
      subject,
      html,
      attachments,
    });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Fehler beim Senden der E-Mail:', error);
    return { success: false, error };
  }
}

// FORMATTER HELPERS — German (de-DE)
const formatPrice = (price: number) =>
  new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(price || 0);

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat('de-DE', { dateStyle: 'long' }).format(date);

const formatPaymentMethodDE = (method: string) => {
  switch (method?.toUpperCase()) {
    case 'BANK_TRANSFER':
      return 'Banküberweisung (Vorkasse)';
    case 'STRIPE':
      return 'Kredit- / Debitkarte';
    case 'PAYPAL':
      return 'PayPal';
    case 'SOFORT':
    case 'KLARNA':
      return 'Sofortüberweisung / Klarna';
    default:
      return method || 'Online-Zahlung';
  }
};

function wrapEmailLayout({
  logo,
  storeName,
  storeEmail,
  storeAddress,
  bodyHtml,
}: {
  logo: string;
  storeName: string;
  storeEmail: string;
  storeAddress: string;
  bodyHtml: string;
}) {
  const siteHost = SITE_URL.replace(/^https?:\/\//, '');
  return `
    <div style="background-color: #f4f6f9; padding: 28px 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #1e293b;">
      <div style="max-width: 620px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 18px rgba(15, 27, 42, 0.06);">
        <div style="background-color: #0F1B2A; padding: 22px 28px; border-bottom: 4px solid #F28611; text-align: center;">
          ${
            logo
              ? `<img src="${logo}" alt="${escapeHtml(storeName)}" style="max-height: 48px; max-width: 220px; object-fit: contain; display: inline-block;" />`
              : `<span style="font-size: 22px; font-weight: 800; color: #F59E0B; letter-spacing: 0.5px;">${escapeHtml(storeName)}</span>`
          }
        </div>
        <div style="padding: 28px;">
          ${bodyHtml}
        </div>
        <div style="background-color: #0F1B2A; color: #94a3b8; padding: 20px 28px; text-align: center; font-size: 12px; line-height: 1.6;">
          <div style="color: #ffffff; font-weight: 700; margin-bottom: 4px;">${escapeHtml(storeName)}</div>
          ${storeAddress ? `<div>${escapeHtml(storeAddress)}</div>` : ''}
          <div>
            ${storeEmail ? `E-Mail: <a href="mailto:${escapeHtml(storeEmail)}" style="color: #F59E0B; text-decoration: none;">${escapeHtml(storeEmail)}</a> &nbsp;|&nbsp; ` : ''}
            <a href="${SITE_URL}" style="color: #F59E0B; text-decoration: none;">${escapeHtml(siteHost)}</a>
          </div>
          <div style="margin-top: 8px; font-size: 11px; color: #64748b;">© ${new Date().getFullYear()} ${escapeHtml(storeName)}. Alle Rechte vorbehalten.</div>
        </div>
      </div>
    </div>
  `;
}

function buildOrderItemsTable(order: any) {
  const items = order.items || [];
  let shippingCost = 0;
  try {
    const meta =
      typeof order.destinationAddress === 'string'
        ? JSON.parse(order.destinationAddress)
        : order.destinationAddress;
    if (typeof meta?.shippingCost === 'number') shippingCost = meta.shippingCost;
  } catch {}

  const rows = items
    .map((item: any) => {
      const title = escapeHtml(item.product?.title || item.title || 'Artikel');
      const qty = Number(item.quantity || 1);
      const lineTotal = Number(item.price || 0) * qty;
      return `
        <tr>
          <td style="padding: 10px 8px; border-bottom: 1px solid #f1f5f9; font-size: 13px; color: #0F1B2A;">${title}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #f1f5f9; font-size: 13px; text-align: center; color: #475569;">${qty}×</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #f1f5f9; font-size: 13px; text-align: right; font-weight: 700; color: #0F1B2A;">${formatPrice(lineTotal)}</td>
        </tr>
      `;
    })
    .join('');

  return `
    <table style="width: 100%; border-collapse: collapse; margin: 18px 0;">
      <thead>
        <tr style="background-color: #f8fafc;">
          <th style="padding: 10px 8px; text-align: left; font-size: 11px; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0;">Artikel</th>
          <th style="padding: 10px 8px; text-align: center; font-size: 11px; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0;">Menge</th>
          <th style="padding: 10px 8px; text-align: right; font-size: 11px; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0;">Betrag</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="2" style="padding: 8px; text-align: right; font-size: 13px; color: #64748b;">Versandkosten:</td>
          <td style="padding: 8px; text-align: right; font-size: 13px; font-weight: 600; color: #0F1B2A;">${shippingCost > 0 ? formatPrice(shippingCost) : 'Kostenlos'}</td>
        </tr>
        <tr>
          <td colspan="2" style="padding: 10px 8px; text-align: right; font-size: 15px; font-weight: 800; color: #0F1B2A; border-top: 2px solid #0F1B2A;">Gesamtbetrag (inkl. MwSt.):</td>
          <td style="padding: 10px 8px; text-align: right; font-size: 15px; font-weight: 800; color: #F28611; border-top: 2px solid #0F1B2A;">${formatPrice(order.total)}</td>
        </tr>
      </tfoot>
    </table>
  `;
}

// 1. Client Order Confirmation (with PDF Invoice attachment)
export async function sendClientOrderConfirmation(order: any, userEmail: string, userName: string) {
  try {
    const branding = await getTransporter().catch(() => ({
      logo: `${SITE_URL}/franke-logo.png`,
      storeName: 'Franke Fahrrad',
      storeEmail: '',
      storeAddress: 'Deutschland',
      bank: { holder: 'Franke Fahrrad', iban: '', bic: '', bankName: '' },
    }));

    const orderId = order.id.slice(-6).toUpperCase();
    const isBankTransfer = order.paymentMethod?.toUpperCase() === 'BANK_TRANSFER';

    const bankBox =
      isBankTransfer && branding.bank.iban
        ? `
          <div style="background-color: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 16px; margin: 18px 0;">
            <div style="font-size: 13px; font-weight: 800; color: #9a3412; margin-bottom: 8px;">🏦 Zahlung per Banküberweisung (Vorkasse)</div>
            <p style="font-size: 13px; color: #7c2d12; margin: 0 0 10px;">
              Bitte überweisen Sie den Gesamtbetrag unter Angabe der Bestellnummer <strong>#FF-${orderId}</strong> als Verwendungszweck:
            </p>
            <table style="width: 100%; font-size: 13px; color: #1e293b;">
              <tr><td style="padding: 3px 0; color: #64748b;">Empfänger:</td><td style="font-weight: 700;">${escapeHtml(branding.bank.holder)}</td></tr>
              ${branding.bank.bankName ? `<tr><td style="padding: 3px 0; color: #64748b;">Bank:</td><td style="font-weight: 700;">${escapeHtml(branding.bank.bankName)}</td></tr>` : ''}
              <tr><td style="padding: 3px 0; color: #64748b;">IBAN:</td><td style="font-weight: 700; font-family: monospace;">${escapeHtml(branding.bank.iban)}</td></tr>
              ${branding.bank.bic ? `<tr><td style="padding: 3px 0; color: #64748b;">BIC:</td><td style="font-weight: 700; font-family: monospace;">${escapeHtml(branding.bank.bic)}</td></tr>` : ''}
              <tr><td style="padding: 3px 0; color: #64748b;">Verwendungszweck:</td><td style="font-weight: 700; color: #F28611;">#FF-${orderId}</td></tr>
            </table>
            <p style="font-size: 12px; color: #7c2d12; margin: 10px 0 0;">
              Sobald Ihre Zahlung eingegangen ist, wird Ihr Fahrrad montiert, werkstattgeprüft und versendet.
            </p>
          </div>
        `
        : '';

    const bodyHtml = `
      <h1 style="font-size: 21px; font-weight: 800; color: #0F1B2A; margin: 0 0 12px;">
        Vielen Dank für Ihre Bestellung, ${escapeHtml(userName) || 'liebe Kundin / lieber Kunde'}!
      </h1>
      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 16px;">
        Wir haben Ihre Bestellung <strong>#FF-${orderId}</strong> vom ${formatDate(new Date(order.createdAt))} erfolgreich erhalten.
        Die Rechnung finden Sie im Anhang als PDF-Dokument.
      </p>
      <div style="background-color: #f8fafc; border-radius: 10px; padding: 12px 16px; font-size: 13px; color: #334155; margin-bottom: 12px;">
        <strong>Zahlungsart:</strong> ${formatPaymentMethodDE(order.paymentMethod)}
      </div>
      ${bankBox}
      <h2 style="font-size: 15px; font-weight: 800; color: #0F1B2A; margin: 20px 0 6px;">Bestellübersicht #FF-${orderId}</h2>
      ${buildOrderItemsTable(order)}
      <div style="text-align: center; margin-top: 22px;">
        <a href="${SITE_URL}/order-tracking" style="display: inline-block; background-color: #F28611; color: #ffffff; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 10px; text-decoration: none;">
          Bestellstatus verfolgen
        </a>
      </div>
    `;

    // Attach PDF invoice automatically
    const attachments: any[] = [];
    try {
      const { generateInvoicePDF } = await import('@/lib/pdfGenerator');
      const pdfBuffer = await generateInvoicePDF(order);
      attachments.push({
        filename: `Rechnung-FF-${orderId}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      });
    } catch (pdfErr) {
      console.warn('Rechnungs-PDF konnte nicht angehängt werden:', pdfErr);
    }

    const html = wrapEmailLayout({
      logo: branding.logo,
      storeName: branding.storeName,
      storeEmail: branding.storeEmail,
      storeAddress: branding.storeAddress,
      bodyHtml,
    });

    return await sendEmail({
      to: userEmail,
      subject: `Bestellbestätigung #FF-${orderId} – ${branding.storeName}`,
      html,
      attachments,
    });
  } catch (error) {
    console.error('Fehler in sendClientOrderConfirmation:', error);
    return { success: false, error };
  }
}

// 2. Admin New Order Notification
export async function sendAdminOrderNotification(order: any, adminEmail: string, customerDetails: any) {
  try {
    const branding = await getTransporter().catch(() => ({
      logo: `${SITE_URL}/franke-logo.png`,
      storeName: 'Franke Fahrrad',
      storeEmail: '',
      storeAddress: '',
    }));

    const orderId = order.id.slice(-6).toUpperCase();
    const billingName = escapeHtml(
      customerDetails?.name ||
        `${customerDetails?.firstName || ''} ${customerDetails?.lastName || ''}`.trim() ||
        order.user?.email ||
        'Kunde'
    );

    const bodyHtml = `
      <h1 style="font-size: 20px; font-weight: 800; color: #0F1B2A; margin: 0 0 10px;">
        🎉 Neue Bestellung eingegangen: #FF-${orderId}
      </h1>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px;">
        Neue Bestellung von <strong>${billingName}</strong> am ${formatDate(new Date(order.createdAt))}.
      </p>
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; font-size: 13px; color: #334155;">
        <div><strong>Kunde:</strong> ${billingName}</div>
        ${customerDetails?.email ? `<div><strong>E-Mail:</strong> ${escapeHtml(customerDetails.email)}</div>` : ''}
        ${customerDetails?.phone ? `<div><strong>Telefon:</strong> ${escapeHtml(customerDetails.phone)}</div>` : ''}
        <div><strong>Zahlungsart:</strong> ${formatPaymentMethodDE(order.paymentMethod)}</div>
      </div>
      ${buildOrderItemsTable(order)}
      <div style="text-align: center; margin-top: 20px;">
        <a href="${SITE_URL}/admin/orders/${order.id}" style="display: inline-block; background-color: #F28611; color: #ffffff; font-weight: 700; font-size: 13px; padding: 12px 24px; border-radius: 10px; text-decoration: none;">
          Bestellung im Admin-Bereich öffnen
        </a>
      </div>
    `;

    const html = wrapEmailLayout({
      logo: branding.logo,
      storeName: branding.storeName,
      storeEmail: branding.storeEmail,
      storeAddress: branding.storeAddress,
      bodyHtml,
    });

    return await sendEmail({
      to: adminEmail,
      subject: `[Neue Bestellung] #FF-${orderId} – ${formatPrice(order.total)} (${billingName})`,
      html,
    });
  } catch (error) {
    console.error('Fehler in sendAdminOrderNotification:', error);
    return { success: false, error };
  }
}

// 3. Order Status Update Email
export async function sendOrderStatusUpdate(order: any, userEmail: string, status: string) {
  try {
    const branding = await getTransporter().catch(() => ({
      logo: `${SITE_URL}/franke-logo.png`,
      storeName: 'Franke Fahrrad',
      storeEmail: '',
      storeAddress: 'Deutschland',
    }));

    const orderId = order.id.slice(-6).toUpperCase();
    let title = 'Status-Update zu Ihrer Bestellung';
    let message = `Der Status Ihrer Bestellung <strong>#FF-${orderId}</strong> wurde aktualisiert.`;
    let subject = `Status-Update zu Ihrer Bestellung #FF-${orderId} – ${branding.storeName}`;

    switch (status?.toUpperCase()) {
      case 'SHIPPED':
        title = 'Ihre Bestellung ist unterwegs! 🚚';
        message = `Gute Nachrichten: Ihre Bestellung <strong>#FF-${orderId}</strong> wurde versendet und ist nun auf dem Weg zu Ihnen.`;
        subject = `Ihre Bestellung #FF-${orderId} wurde versendet! 🚚 – ${branding.storeName}`;
        break;
      case 'DELIVERED':
        title = 'Ihre Bestellung wurde zugestellt! 📦';
        message = `Ihre Bestellung <strong>#FF-${orderId}</strong> wurde erfolgreich zugestellt. Wir wünschen Ihnen viel Freude und allzeit gute Fahrt!`;
        subject = `Ihre Bestellung #FF-${orderId} wurde zugestellt! – ${branding.storeName}`;
        break;
      case 'PROCESSING':
      case 'PAID':
        title = 'Ihre Bestellung wird vorbereitet ⚙️';
        message = `Vielen Dank! Ihre Bestellung <strong>#FF-${orderId}</strong> befindet sich in der Bearbeitung und wird von unserer Werkstatt sorgfältig für den Versand vorbereitet.`;
        subject = `Ihre Bestellung #FF-${orderId} wird vorbereitet – ${branding.storeName}`;
        break;
      case 'CANCELLED':
        title = 'Information zu Ihrer Stornierung';
        message = `Ihre Bestellung <strong>#FF-${orderId}</strong> wurde storniert. Falls bereits eine Zahlung erfolgt ist, wird der Betrag automatisch erstattet.`;
        subject = `Stornierung Ihrer Bestellung #FF-${orderId} – ${branding.storeName}`;
        break;
    }

    const trackingHtml = order.trackingNumber
      ? `<div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 12px 16px; margin: 14px 0; font-size: 13px; color: #166534;">
           <strong>Sendungsnummer:</strong> ${escapeHtml(order.trackingNumber)}
         </div>`
      : '';

    const bodyHtml = `
      <h1 style="font-size: 20px; font-weight: 800; color: #0F1B2A; margin: 0 0 12px;">${title}</h1>
      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 14px;">${message}</p>
      ${trackingHtml}
      ${buildOrderItemsTable(order)}
      <div style="text-align: center; margin-top: 20px;">
        <a href="${SITE_URL}/order-tracking" style="display: inline-block; background-color: #F28611; color: #ffffff; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 10px; text-decoration: none;">
          Sendung verfolgen
        </a>
      </div>
    `;

    const html = wrapEmailLayout({
      logo: branding.logo,
      storeName: branding.storeName,
      storeEmail: branding.storeEmail,
      storeAddress: branding.storeAddress,
      bodyHtml,
    });

    return await sendEmail({ to: userEmail, subject, html });
  } catch (error) {
    console.error('Fehler in sendOrderStatusUpdate:', error);
    return { success: false, error };
  }
}

// 4. Abandoned Cart Recovery Email
export async function sendAbandonedCartRecoveryEmail(
  cart: any,
  userEmail: string,
  userName: string,
  checkoutUrl: string
) {
  try {
    const branding = await getTransporter().catch(() => ({
      logo: `${SITE_URL}/franke-logo.png`,
      storeName: 'Franke Fahrrad',
      storeEmail: '',
      storeAddress: 'Deutschland',
    }));

    const items = Array.isArray(cart?.cartData) ? cart.cartData : [];
    const itemsList = items
      .slice(0, 6)
      .map(
        (i: any) =>
          `<li style="margin-bottom: 6px; font-size: 13px; color: #334155;"><strong>${escapeHtml(i.title || 'Artikel')}</strong> (${i.quantity || 1}×) – ${formatPrice(i.price || 0)}</li>`
      )
      .join('');

    const bodyHtml = `
      <h1 style="font-size: 20px; font-weight: 800; color: #0F1B2A; margin: 0 0 12px;">
        Hallo ${escapeHtml(userName) || 'Fahrrad-Fan'}, Ihr Warenkorb wartet noch auf Sie!
      </h1>
      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 14px;">
        Sie haben bei <strong>${escapeHtml(branding.storeName)}</strong> Artikel im Warenkorb gespeichert. Schließen Sie Ihre Bestellung jetzt bequem ab, solange Ihr Wunschmodell noch auf Lager ist:
      </p>
      ${itemsList ? `<ul style="padding-left: 18px; margin: 0 0 18px;">${itemsList}</ul>` : ''}
      <div style="text-align: center; margin: 22px 0;">
        <a href="${checkoutUrl || `${SITE_URL}/checkout`}" style="display: inline-block; background-color: #F28611; color: #ffffff; font-weight: 700; font-size: 14px; padding: 13px 26px; border-radius: 10px; text-decoration: none;">
          Bestellung jetzt abschließen &rarr;
        </a>
      </div>
    `;

    const html = wrapEmailLayout({
      logo: branding.logo,
      storeName: branding.storeName,
      storeEmail: branding.storeEmail,
      storeAddress: branding.storeAddress,
      bodyHtml,
    });

    return await sendEmail({
      to: userEmail,
      subject: `Ihre Artikel warten noch im Warenkorb – ${branding.storeName}`,
      html,
    });
  } catch (error) {
    console.error('Fehler in sendAbandonedCartRecoveryEmail:', error);
    return { success: false, error };
  }
}

// 5. Post-Delivery Review Request Email
export async function sendReviewRequestEmail(order: any, userEmail: string, userName: string, storeUrl: string) {
  try {
    const branding = await getTransporter().catch(() => ({
      logo: `${SITE_URL}/franke-logo.png`,
      storeName: 'Franke Fahrrad',
      storeEmail: '',
      storeAddress: 'Deutschland',
    }));

    const orderId = order.id.slice(-6).toUpperCase();
    const baseUrl = storeUrl || SITE_URL;
    const firstSlug = order.items?.[0]?.product?.slug;
    const reviewLink = firstSlug ? `${baseUrl}/produto/${firstSlug}#reviews` : `${baseUrl}/account/orders`;

    const bodyHtml = `
      <h1 style="font-size: 20px; font-weight: 800; color: #0F1B2A; margin: 0 0 12px;">
        Wie zufrieden sind Sie mit Ihrer Bestellung, ${escapeHtml(userName) || 'lieber Kunde'}?
      </h1>
      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 16px;">
        Wir hoffen, dass Sie viel Freude mit Ihrer Bestellung <strong>#FF-${orderId}</strong> bei <strong>${escapeHtml(branding.storeName)}</strong> haben!
        Mit einer kurzen Bewertung helfen Sie anderen Kundinnen und Kunden bei der Auswahl des passenden Bikes.
      </p>
      <div style="text-align: center; margin: 22px 0;">
        <a href="${reviewLink}" style="display: inline-block; background-color: #F28611; color: #ffffff; font-weight: 700; font-size: 14px; padding: 13px 26px; border-radius: 10px; text-decoration: none;">
          ⭐ Jetzt Bewertung abgeben
        </a>
      </div>
    `;

    const html = wrapEmailLayout({
      logo: branding.logo,
      storeName: branding.storeName,
      storeEmail: branding.storeEmail,
      storeAddress: branding.storeAddress,
      bodyHtml,
    });

    return await sendEmail({
      to: userEmail,
      subject: `Wie war Ihre Erfahrung? Bewerten Sie Bestellung #FF-${orderId} – ${branding.storeName}`,
      html,
    });
  } catch (error) {
    console.error('Fehler in sendReviewRequestEmail:', error);
    return { success: false, error };
  }
}

// 6. Admin Low Stock Alert
export async function sendLowStockAlertEmail(
  productTitle: string,
  variationName: string | null,
  currentStock: number,
  threshold: number,
  adminEmail: string,
  storeUrl: string,
  productId: string
) {
  try {
    const branding = await getTransporter().catch(() => ({
      logo: `${SITE_URL}/franke-logo.png`,
      storeName: 'Franke Fahrrad',
      storeEmail: '',
      storeAddress: '',
    }));

    const productLabel = variationName ? `${productTitle} (${variationName})` : productTitle;
    const baseUrl = storeUrl || SITE_URL;

    const bodyHtml = `
      <h1 style="font-size: 19px; font-weight: 800; color: #b91c1c; margin: 0 0 12px;">
        ⚠️ Niedriger Lagerbestand
      </h1>
      <p style="font-size: 14px; color: #334155; line-height: 1.6;">
        Das Produkt <strong>${escapeHtml(productLabel)}</strong> hat den Mindestbestand (${threshold}) erreicht oder unterschritten.
      </p>
      <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 14px; margin: 14px 0; font-size: 14px; color: #991b1b;">
        Aktueller Bestand: <strong>${currentStock} Stück</strong>
      </div>
      <div style="text-align: center; margin-top: 18px;">
        <a href="${baseUrl}/admin/products/${productId}" style="display: inline-block; background-color: #F28611; color: #ffffff; font-weight: 700; font-size: 13px; padding: 11px 22px; border-radius: 10px; text-decoration: none;">
          Produkt im Admin öffnen
        </a>
      </div>
    `;

    const html = wrapEmailLayout({
      logo: branding.logo,
      storeName: branding.storeName,
      storeEmail: branding.storeEmail,
      storeAddress: branding.storeAddress,
      bodyHtml,
    });

    return await sendEmail({
      to: adminEmail,
      subject: `⚠️ [Lagerbestand niedrig] ${productLabel} – nur noch ${currentStock} Stück`,
      html,
    });
  } catch (error) {
    console.error('Fehler in sendLowStockAlertEmail:', error);
    return { success: false, error };
  }
}

// 7. Admin New Chat Message Notification
export async function sendAdminNewChatMessageEmail(
  guestName: string,
  guestEmail: string | null,
  messageContent: string,
  adminEmail: string,
  storeUrl: string
) {
  try {
    const branding = await getTransporter().catch(() => ({
      logo: `${SITE_URL}/franke-logo.png`,
      storeName: 'Franke Fahrrad',
      storeEmail: '',
      storeAddress: '',
    }));

    const baseUrl = storeUrl || SITE_URL;
    const bodyHtml = `
      <h1 style="font-size: 19px; font-weight: 800; color: #0F1B2A; margin: 0 0 12px;">
        💬 Neue Nachricht im Kundenchat
      </h1>
      <div style="font-size: 13px; color: #475569; margin-bottom: 12px;">
        <strong>Absender:</strong> ${escapeHtml(guestName || 'Besucher')} ${guestEmail ? `(${escapeHtml(guestEmail)})` : ''}
      </div>
      <div style="background-color: #f8fafc; border-left: 4px solid #F28611; padding: 14px; border-radius: 8px; font-size: 14px; color: #0F1B2A; white-space: pre-wrap;">
        ${escapeHtml(messageContent)}
      </div>
      <div style="text-align: center; margin-top: 20px;">
        <a href="${baseUrl}/admin/chat" style="display: inline-block; background-color: #F28611; color: #ffffff; font-weight: 700; font-size: 13px; padding: 11px 22px; border-radius: 10px; text-decoration: none;">
          Im Admin-Chat antworten
        </a>
      </div>
    `;

    const html = wrapEmailLayout({
      logo: branding.logo,
      storeName: branding.storeName,
      storeEmail: branding.storeEmail,
      storeAddress: branding.storeAddress,
      bodyHtml,
    });

    return await sendEmail({
      to: adminEmail,
      replyTo: guestEmail || undefined,
      subject: `💬 [Kundenchat] Neue Nachricht von ${guestName || 'Besucher'}`,
      html,
    });
  } catch (error) {
    console.error('Fehler in sendAdminNewChatMessageEmail:', error);
    return { success: false, error };
  }
}

// 8. Newsletter Welcome Email
export async function sendNewsletterWelcomeEmail(userEmail: string) {
  try {
    const branding = await getTransporter().catch(() => ({
      logo: `${SITE_URL}/franke-logo.png`,
      storeName: 'Franke Fahrrad',
      storeEmail: '',
      storeAddress: 'Deutschland',
    }));

    const bodyHtml = `
      <h1 style="font-size: 21px; font-weight: 800; color: #0F1B2A; margin: 0 0 12px;">
        Willkommen bei ${escapeHtml(branding.storeName)}! 🚲
      </h1>
      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 16px;">
        Vielen Dank für Ihre Anmeldung zu unserem Newsletter! Freuen Sie sich auf exklusive Angebote, E-Bike-Neuheiten und Experten-Tipps rund ums Fahrrad.
      </p>
      <div style="background-color: #fff7ed; border: 1px dashed #F28611; border-radius: 12px; padding: 16px; text-align: center; margin: 18px 0;">
        <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #9a3412; font-weight: 700;">Ihre Vorteile</div>
        <ul style="list-style: none; padding: 0; margin: 10px 0 0; font-size: 13px; color: #334155; line-height: 1.8;">
          <li>⚡ Exklusive Deals auf E-Bikes, MTB, Gravelbikes &amp; Elektroscooter</li>
          <li>🔧 Fachmännisch montiert &amp; werkstattgeprüft geliefert</li>
          <li>🚚 Kostenloser Standardversand in Deutschland ab 150 €</li>
        </ul>
      </div>
      <div style="text-align: center; margin-top: 22px;">
        <a href="${SITE_URL}/shop" style="display: inline-block; background-color: #F28611; color: #ffffff; font-weight: 700; font-size: 14px; padding: 13px 28px; border-radius: 10px; text-decoration: none;">
          Jetzt Fahrräder entdecken &rarr;
        </a>
      </div>
    `;

    const html = wrapEmailLayout({
      logo: branding.logo,
      storeName: branding.storeName,
      storeEmail: branding.storeEmail,
      storeAddress: branding.storeAddress,
      bodyHtml,
    });

    return await sendEmail({
      to: userEmail,
      subject: `Willkommen bei ${branding.storeName}! Exklusive E-Bike & Fahrrad-Angebote 🚲`,
      html,
    });
  } catch (error) {
    console.error('Fehler in sendNewsletterWelcomeEmail:', error);
    return { success: false, error };
  }
}

// 9. Supervision Live Admin Alert Email
export async function sendAdminAlertEmail({
  title,
  message,
  details,
}: {
  title: string;
  message: string;
  details?: Record<string, any>;
}) {
  try {
    const settingsDb = await prisma.setting.findMany({
      where: { key: { in: ['CONTACT_RECEIVER_EMAIL', 'SMTP_USER'] } },
    });
    const sMap = settingsDb.reduce((acc, s) => ({ ...acc, [s.key]: s.value }), {} as Record<string, string>);
    const recipient = sMap['CONTACT_RECEIVER_EMAIL'] || sMap['SMTP_USER'];
    if (!recipient) return { success: false, error: 'No admin email configured' };

    const branding = await getTransporter().catch(() => ({
      logo: `${SITE_URL}/franke-logo.png`,
      storeName: 'Franke Fahrrad',
      storeEmail: '',
      storeAddress: '',
    }));

    const detailsHtml =
      details && Object.keys(details).length > 0
        ? `
          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; margin-top: 14px;">
            <table style="width: 100%; font-size: 13px; color: #334155;">
              ${Object.entries(details)
                .map(
                  ([k, v]) => `
                    <tr>
                      <td style="padding: 4px 8px 4px 0; font-weight: 700; color: #0F1B2A; vertical-align: top;">${escapeHtml(k)}:</td>
                      <td style="padding: 4px 0; word-break: break-word;">${escapeHtml(typeof v === 'object' ? JSON.stringify(v) : String(v))}</td>
                    </tr>
                  `
                )
                .join('')}
            </table>
          </div>
        `
        : '';

    const bodyHtml = `
      <h1 style="font-size: 19px; font-weight: 800; color: #0F1B2A; margin: 0 0 10px;">
        🚨 ${escapeHtml(title)}
      </h1>
      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0;">${escapeHtml(message)}</p>
      ${detailsHtml}
    `;

    const html = wrapEmailLayout({
      logo: branding.logo,
      storeName: branding.storeName,
      storeEmail: branding.storeEmail,
      storeAddress: branding.storeAddress,
      bodyHtml,
    });

    return await sendEmail({
      to: recipient,
      subject: `🚨 [${branding.storeName} Hinweis] ${title}`,
      html,
    });
  } catch (error) {
    console.error('Fehler in sendAdminAlertEmail:', error);
    return { success: false, error };
  }
}
