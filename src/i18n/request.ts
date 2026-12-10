import { getRequestConfig } from 'next-intl/server';
import { headers } from 'next/headers';
import prisma from '@/lib/prisma';

export default getRequestConfig(async () => {
  let pathname = '/';
  try {
    const headersList = await headers();
    pathname = headersList.get('x-pathname') || '/';
  } catch (error) {
    pathname = '/';
  }

  const isAdminRoute = pathname.startsWith('/admin');

  // Fetch settings from DB
  let activeLanguage = 'de';
  let translationScope = 'all'; // 'frontend_only', 'admin_only', 'all'

  try {
    const langSetting = await prisma.setting.findUnique({ where: { key: 'active_language' } });
    const scopeSetting = await prisma.setting.findUnique({ where: { key: 'translation_scope' } });
    
    if (langSetting) activeLanguage = langSetting.value;
    if (scopeSetting) translationScope = scopeSetting.value;
  } catch (error) {
    console.error("Failed to fetch i18n settings", error);
  }

  // Determine locale based on scope options
  // Storefront is German-only (Fahrrad Franke). Public pages are always rendered in `de`
  // so <html lang> and all SEO texts stay German even if the DB setting can't be read.
  let locale = 'de';

  if (isAdminRoute && (translationScope === 'all' || translationScope === 'admin_only')) {
    locale = activeLanguage;
  }

  let messages;
  if (locale === 'pt') {
    messages = (await import('../../messages/pt.json')).default;
  } else if (locale === 'fr') {
    messages = (await import('../../messages/fr.json')).default;
  } else if (locale === 'es') {
    messages = (await import('../../messages/es.json')).default;
  } else if (locale === 'de') {
    messages = (await import('../../messages/de.json')).default;
  } else if (locale === 'en') {
    messages = (await import('../../messages/en.json')).default;
  } else {
    messages = (await import('../../messages/de.json')).default;
  }

  return {
    locale,
    messages
  };
});
