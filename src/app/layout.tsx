import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import CurrencyProvider from "@/components/CurrencyProvider";
import { defaultCurrencyOptions } from "@/lib/formatPrice";
import DeferredWidgets from "@/components/layout/DeferredWidgets";
import StoreLayout from "@/components/layout/StoreLayout";
import ThemeProvider from "@/components/layout/ThemeProvider";
import ZoomController from "@/components/layout/ZoomController";
import GoogleAnalytics from '@/components/layout/GoogleAnalytics';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getLocale } from 'next-intl/server';
import { PostHogProvider } from '@/components/providers/PostHogProvider';
import { Toaster } from 'react-hot-toast';
import { getCachedSettings, getCachedCategoriesTree, getCachedProductCounts } from '@/lib/cache';
import { safeJsonLd } from '@/lib/security';
import { SITE_URL } from '@/lib/site';
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const storeName = process.env.NEXT_PUBLIC_STORE_NAME || "Fahrrad Franke";

const DEFAULT_HOME_TITLE = `${storeName} – E-Bikes, Mountainbikes & Fahrräder online kaufen`;
const DEFAULT_HOME_DESCRIPTION = "E-Bikes, Mountainbikes, Gravel- & Trekkingräder von KTM, Cube & Co. ✓ Montiert & fahrbereit ✓ 30 Tage Rückgabe ✓ Schneller Versand.";

export async function generateMetadata(): Promise<Metadata> {
  const settingsMap = await getCachedSettings();
  const faviconUrl = settingsMap['FAVICON_IMAGE'];
  const title = settingsMap['HOME_META_TITLE'] || DEFAULT_HOME_TITLE;
  const description = settingsMap['HOME_META_DESCRIPTION'] || DEFAULT_HOME_DESCRIPTION;
  const ogImage = settingsMap['OG_DEFAULT_IMAGE'] || settingsMap['HEADER_LOGO_IMAGE'] || '/franke-logo.png';

  const baseUrl = SITE_URL;

  return {
    metadataBase: new URL(baseUrl),
    title: title,
    description: description,
    openGraph: {
      title: title,
      description: description,
      url: baseUrl,
      siteName: storeName,
      locale: 'de_DE',
      images: [
        {
          url: ogImage,
          alt: `${storeName} – Fahrräder & E-Bikes`,
        }
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: [ogImage],
    },
    icons: faviconUrl ? {
      icon: [
        { url: faviconUrl },
        { url: faviconUrl, type: 'image/png' },
        { url: faviconUrl, type: 'image/x-icon' },
      ],
      shortcut: [faviconUrl],
      apple: [
        { url: faviconUrl },
      ],
    } : undefined,
    verification: settingsMap['GOOGLE_SITE_VERIFICATION'] ? {
      google: settingsMap['GOOGLE_SITE_VERIFICATION']
    } : undefined
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const messages = await getMessages();
  const locale = await getLocale();
  
  let userRole: 'ADMIN' | 'CUSTOMER' | null = null;
  
  const settingsMap = await getCachedSettings();
  
  const currencyOptions = {
    currencySymbol: settingsMap.currencySymbol || defaultCurrencyOptions.currencySymbol,
    currencyPosition: (settingsMap.currencyPosition as any) || defaultCurrencyOptions.currencyPosition,
    thousandSeparator: settingsMap.thousandSeparator !== undefined ? settingsMap.thousandSeparator : defaultCurrencyOptions.thousandSeparator,
    decimalSeparator: settingsMap.decimalSeparator || defaultCurrencyOptions.decimalSeparator,
    taxIncludedInPrice: settingsMap.TAX_INCLUDED_IN_PRICE === 'true',
    defaultVatRate: Number(settingsMap.DEFAULT_VAT_RATE) || 20,
  };
  const contactSlug = settingsMap.CONTACT_SLUG || 'contact';
  const defaultMenuLinks = [
    { label: 'Startseite', url: '/' },
    { label: 'Shop', url: '/shop' },
    { label: 'Versand', url: '/versandpolitik' },
    { label: 'Impressum', url: '/impressum' },
    { label: 'Kontakt', url: `/${contactSlug}` },
  ];

  let menuLinks = defaultMenuLinks;
  try {
    if (settingsMap.HEADER_MENU_LINKS) {
      menuLinks = JSON.parse(settingsMap.HEADER_MENU_LINKS);
    }
  } catch (e) {
    console.error("Erreur parsing HEADER_MENU_LINKS", e);
  }
  
  const defaultFooterColumns = [
    { title: 'Informationen', links: [{ label: 'Über uns', url: '/ueber-uns' }, { label: 'Kontakt', url: `/${contactSlug}` }] },
    { title: 'Shop', links: [{ label: 'Alle Fahrräder', url: '/shop' }, { label: 'Angebote', url: '/sale' }] }
  ];
  let footerColumns = defaultFooterColumns;
  try {
    if (settingsMap.FOOTER_COLUMNS) {
      footerColumns = JSON.parse(settingsMap.FOOTER_COLUMNS);
    }
  } catch (e) {}

  const defaultTopBarLinks = [
    { label: 'Sendungsverfolgung', icon: 'truck', url: '/order-tracking' },
  ];
  let topBarLinks = defaultTopBarLinks;
  try {
    if (settingsMap.TOP_BAR_LINKS) {
      topBarLinks = JSON.parse(settingsMap.TOP_BAR_LINKS);
    }
  } catch (e) {}

  topBarLinks = (topBarLinks || [])
    .filter((link: any) => !link.label?.toLowerCase().includes('store') && !link.url?.includes('store-locator'))
    .map((link: any) => {
      if (link.label?.toLowerCase().includes('order') || link.label?.toLowerCase().includes('track') || link.url?.includes('order-tracking')) {
        return { ...link, label: 'Sendungsverfolgung' };
      }
      return link;
    });

  const { newCount: newProductsCount, hotCount: hotProductsCount, saleCount: saleProductsCount } = await getCachedProductCounts();

  const storeName = process.env.NEXT_PUBLIC_STORE_NAME || "Fahrrad Franke";

  const storeSettings = {
    announcement: settingsMap.HEADER_ANNOUNCEMENT_TEXT || settingsMap.HEADER_ANNOUNCEMENT || 'Montiert & fahrbereit geliefert · 30 Tage Rückgaberecht · Werkstattgeprüft',
    logoImage: settingsMap.HEADER_LOGO_IMAGE && settingsMap.HEADER_LOGO_IMAGE !== '/logo.png' ? settingsMap.HEADER_LOGO_IMAGE : '',
    supportPhone: settingsMap.FOOTER_SUPPORT_PHONE ?? settingsMap.HEADER_SUPPORT_PHONE ?? '',
    supportEmail: settingsMap.FOOTER_SUPPORT_EMAIL ?? settingsMap.HEADER_SUPPORT_EMAIL ?? '',
    menuLinks: menuLinks,
    topBarLinks: topBarLinks,
    loginText: settingsMap.LOGIN_TEXT,
    myAccountText: settingsMap.MY_ACCOUNT_TEXT,
    adminDashboardText: settingsMap.ADMIN_DASHBOARD_TEXT,
    topBarBgColor: settingsMap.TOP_BAR_BG_COLOR || '#ffffff',
    topBarTextColor: settingsMap.TOP_BAR_TEXT_COLOR || '#4b5563',
    footerBgColor: settingsMap.FOOTER_BG_COLOR || '#0B131E',
    footerTextColor: settingsMap.FOOTER_TEXT_COLOR || '#d1d5db',
    footerHeadingColor: settingsMap.FOOTER_HEADING_COLOR || '#ffffff',
    footerAddress1: settingsMap.FOOTER_ADDRESS_1 ?? '',
    footerAddress2: settingsMap.FOOTER_ADDRESS_2 ?? 'Schneller & sicherer Speditionsversand in Deutschland & Europa',
    footerLocationsTitle: settingsMap.FOOTER_LOCATIONS_TITLE || 'Liefergebiet',
    footerNewsletterTitle: settingsMap.FOOTER_NEWSLETTER_TITLE || `${storeName} Newsletter`,
    footerNewsletterText: settingsMap.FOOTER_NEWSLETTER_TEXT || 'Erhalten Sie exklusive Angebote, E-Bike-Neuheiten und Experten-Tipps direkt in Ihr Postfach.',
    footerNewsletterPlaceholder: settingsMap.FOOTER_NEWSLETTER_PLACEHOLDER || 'Ihre E-Mail-Adresse...',
    footerCallUsText: settingsMap.FOOTER_CALL_US_TEXT || 'Kundenservice',
    footerCopyright: settingsMap.FOOTER_COPYRIGHT || `© ${new Date().getFullYear()} ${storeName}. Alle Rechte vorbehalten.`,
    footerSocialFacebook: settingsMap.FOOTER_SOCIAL_FACEBOOK || '#',
    footerSocialTwitter: settingsMap.FOOTER_SOCIAL_TWITTER || '#',
    footerSocialInstagram: settingsMap.FOOTER_SOCIAL_INSTAGRAM || '#',
    footerSocialLinkedin: settingsMap.FOOTER_SOCIAL_LINKEDIN || '#',
    footerColumns: footerColumns,
    footerLogoImage: settingsMap.FOOTER_LOGO_IMAGE || '',
    footerDescription: settingsMap.FOOTER_DESCRIPTION || `${storeName} ist Ihr Fachhändler für hochwertige E-Bikes, Mountainbikes, Gravel-, Trekking- und Cityräder sowie Fahrradzubehör. Jedes Rad wird fachmännisch montiert, werkstattgeprüft und fahrbereit geliefert.`,
    footerShowAddress: settingsMap.FOOTER_SHOW_ADDRESS !== 'false',
    footerShowEmail: settingsMap.FOOTER_SHOW_EMAIL !== 'false',
    footerShowPhone: settingsMap.FOOTER_SHOW_PHONE !== 'false',
    footerPaymentAmex: settingsMap.FOOTER_PAYMENT_AMEX !== 'false',
    footerPaymentApplePay: settingsMap.FOOTER_PAYMENT_APPLE_PAY !== 'false',
    footerPaymentGooglePay: settingsMap.FOOTER_PAYMENT_GOOGLE_PAY !== 'false',
    footerPaymentMastercard: settingsMap.FOOTER_PAYMENT_MASTERCARD !== 'false',
    footerPaymentVisa: settingsMap.FOOTER_PAYMENT_VISA !== 'false',
    footerPaymentOpay: settingsMap.FOOTER_PAYMENT_OPAY !== 'false',
    categories: await getCachedCategoriesTree(),
    maintenanceMode: settingsMap.MAINTENANCE_MODE === 'true',
    maintenanceTitle: settingsMap.MAINTENANCE_TITLE || 'Shop im Wartungsmodus',
    maintenanceMessage: settingsMap.MAINTENANCE_MESSAGE || 'Wir aktualisieren gerade unser Fahrrad-Sortiment. Wir sind in Kürze wieder für Sie da!',
    maintenanceImage: settingsMap.MAINTENANCE_IMAGE || '',
    searchBorderColor: settingsMap.SEARCH_BORDER_COLOR || '#d1d5db',
    searchPlaceholder: settingsMap.SEARCH_PLACEHOLDER || 'Nach E-Bikes, MTB, Gravel, Marken suchen...',
    searchBtnText: settingsMap.SEARCH_BTN_TEXT || 'Suchen',
    searchBtnBgColor: settingsMap.SEARCH_BTN_BG_COLOR || '#F28611',
    searchBtnTextColor: settingsMap.SEARCH_BTN_TEXT_COLOR || '#ffffff',
    showNew: newProductsCount > 0,
    showHot: hotProductsCount >= 3,
    showSale: saleProductsCount > 0,
    mobileAboutTitle: settingsMap.MOBILE_ABOUT_TITLE || storeName,
    mobileAboutDesc: settingsMap.MOBILE_ABOUT_DESC || 'Ihr Fachhändler für E-Bikes, Mountainbikes, Gravel- & Cityräder – montiert und fahrbereit geliefert.',
    mobileMenuLinks: (() => {
      try {
        return settingsMap.MOBILE_MENU_LINKS ? JSON.parse(settingsMap.MOBILE_MENU_LINKS) : menuLinks;
      } catch {
        return menuLinks;
      }
    })(),
    mobileContactAddress: (
      (settingsMap.MOBILE_CONTACT_ADDRESS && !settingsMap.MOBILE_CONTACT_ADDRESS.includes('123 Main'))
        ? settingsMap.MOBILE_CONTACT_ADDRESS.trim()
        : (settingsMap.FOOTER_ADDRESS_1?.trim() || settingsMap.CONTACT_ADDRESS?.trim() || '')
    ),
    mobileContactPhone: (
      (settingsMap.MOBILE_CONTACT_PHONE && !settingsMap.MOBILE_CONTACT_PHONE.includes('123 456') && !settingsMap.MOBILE_CONTACT_PHONE.includes('253 000'))
        ? settingsMap.MOBILE_CONTACT_PHONE.trim()
        : (settingsMap.FOOTER_SUPPORT_PHONE?.trim() || settingsMap.HEADER_SUPPORT_PHONE?.trim() || settingsMap.CONTACT_PHONE?.trim() || '')
    ),
    mobileContactEmail: (
      (settingsMap.MOBILE_CONTACT_EMAIL && !settingsMap.MOBILE_CONTACT_EMAIL.includes('example.com'))
        ? settingsMap.MOBILE_CONTACT_EMAIL.trim()
        : (settingsMap.FOOTER_SUPPORT_EMAIL?.trim() || settingsMap.HEADER_SUPPORT_EMAIL?.trim() || settingsMap.CONTACT_EMAIL_DISPLAY?.trim() || '')
    ),
    mobileContactWebsite: settingsMap.MOBILE_CONTACT_WEBSITE && !settingsMap.MOBILE_CONTACT_WEBSITE.includes('example.com')
      ? settingsMap.MOBILE_CONTACT_WEBSITE
      : '',
    mobileHeaderBorderColor: settingsMap.MOBILE_HEADER_BORDER_COLOR || '#d1d5db',
    allCategoriesBgColor: settingsMap.ALL_CATEGORIES_BG_COLOR || '#111827', // text-gray-900 by default
    allCategoriesTextColor: settingsMap.ALL_CATEGORIES_TEXT_COLOR || '#ffffff', // text-white
    contactSlug: contactSlug,
  };

  const rawFont = settingsMap.GLOBAL_FONT_FAMILY || 'Inter';
  const globalFont = /^[A-Za-z0-9 \-]{1,50}$/.test(rawFont) ? rawFont : 'Inter';
  const fontUrl = `https://fonts.googleapis.com/css2?family=${globalFont.replace(/ /g, '+')}:wght@300;400;500;600;700;800&display=swap`;

  // ---- Structured data: BikeStore (LocalBusiness subtype) + WebSite with SearchAction ----
  const toAbsolute = (url?: string) => (!url ? undefined : url.startsWith('http') ? url : `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`);
  const isPlaceholder = (v?: string) => !v || /mystore\.com|example\.com|lenhaecarvao|cabeliminizenda|\+351|253 000/i.test(v);
  const schemaPhone = [settingsMap.FOOTER_SUPPORT_PHONE, settingsMap.HEADER_SUPPORT_PHONE, settingsMap.CONTACT_PHONE].find(v => !isPlaceholder(v));
  const schemaEmail = [settingsMap.FOOTER_SUPPORT_EMAIL, settingsMap.HEADER_SUPPORT_EMAIL, settingsMap.CONTACT_EMAIL_DISPLAY].find(v => !isPlaceholder(v));
  const sameAs = [settingsMap.FOOTER_SOCIAL_FACEBOOK, settingsMap.FOOTER_SOCIAL_INSTAGRAM, settingsMap.FOOTER_SOCIAL_TWITTER, settingsMap.FOOTER_SOCIAL_LINKEDIN]
    .filter((u): u is string => !!u && u.startsWith('http'));
  const storeAddress = settingsMap.STORE_ADDRESS || settingsMap.CONTACT_ADDRESS || (!isPlaceholder(settingsMap.FOOTER_ADDRESS_1) && !/Braga|Portugal/i.test(settingsMap.FOOTER_ADDRESS_1 || '') ? settingsMap.FOOTER_ADDRESS_1 : undefined);

  const storeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BikeStore",
        "@id": `${SITE_URL}/#store`,
        "name": storeName,
        "url": SITE_URL,
        "logo": toAbsolute(settingsMap.HEADER_LOGO_IMAGE || '/franke-logo.png'),
        "image": toAbsolute(settingsMap.HEADER_LOGO_IMAGE || '/franke-logo.png'),
        "description": "Fahrradfachhändler für E-Bikes, Mountainbikes, Gravel-, Trekking- und Cityräder sowie Fahrradzubehör – montiert, werkstattgeprüft und fahrbereit geliefert.",
        "priceRange": "€€",
        "currenciesAccepted": "EUR",
        ...(schemaPhone ? { "telephone": schemaPhone } : {}),
        ...(schemaEmail ? { "email": schemaEmail } : {}),
        "address": {
          "@type": "PostalAddress",
          ...(storeAddress ? { "streetAddress": storeAddress } : {}),
          ...(settingsMap.STORE_POSTAL_CODE ? { "postalCode": settingsMap.STORE_POSTAL_CODE } : {}),
          ...(settingsMap.STORE_CITY ? { "addressLocality": settingsMap.STORE_CITY } : {}),
          "addressCountry": settingsMap.STORE_COUNTRY || "DE",
        },
        ...(sameAs.length ? { "sameAs": sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        "url": SITE_URL,
        "name": storeName,
        "inLanguage": "de-DE",
        "publisher": { "@id": `${SITE_URL}/#store` },
        "potentialAction": {
          "@type": "SearchAction",
          "target": { "@type": "EntryPoint", "urlTemplate": `${SITE_URL}/search?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <html
      lang={locale}
      className={`${inter.variable} h-full antialiased`}
    >
      <head>
        <link rel="alternate" type="application/rss+xml" title={`${storeName} - Blog RSS`} href="/rss.xml" />
        {globalFont !== 'Inter' && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link href={fontUrl} rel="stylesheet" />
            <style>{`
              :root {
                --font-inter: '${globalFont}', sans-serif;
              }
              body, .font-sans {
                font-family: '${globalFont}', sans-serif !important;
              }
            `}</style>
          </>
        )}
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd(storeJsonLd)
          }}
        />
        <ThemeProvider themeColor={settingsMap.THEME_COLOR || '#F28611'} />
        <ZoomController />
        <NextIntlClientProvider messages={messages} locale={locale}>
          <PostHogProvider>
            <CurrencyProvider options={currencyOptions}>
              <StoreLayout settings={storeSettings} userRole={userRole}>
                <Toaster position="bottom-right" />
                {children}
                <DeferredWidgets 
                  chatEnabled={settingsMap.CHAT_ENABLED !== 'false'} 
                  chatStoreName={settingsMap.CHAT_STORE_NAME || settingsMap.STORE_NAME || storeName} 
                  chatStoreIcon={settingsMap.CHAT_STORE_ICON || settingsMap.HEADER_LOGO_IMAGE || settingsMap.FAVICON_IMAGE || '/franke-logo.png'} 
                />
              </StoreLayout>
            </CurrencyProvider>
          </PostHogProvider>
        </NextIntlClientProvider>
        <GoogleAnalytics gaId={settingsMap.GOOGLE_ANALYTICS_ID} />
      </body>
    </html>
  );
}
