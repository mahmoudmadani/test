import { getRequestConfig } from 'next-intl/server';

// Provide a safe default request config to avoid synchronous access to headers
export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;

  if (!locale || !['en', 'ar'].includes(locale)) {
    locale = 'ar';
  }

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default
  };
});
