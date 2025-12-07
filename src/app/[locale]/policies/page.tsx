import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export const metadata: Metadata = {
  title: 'Site Policies | Aqarat Baladi',
  description: 'Read the Terms of Service, Privacy Policy, and Cancellation Policy for using the Aqarat Baladi real estate platform.',
};

export default async function PoliciesPage() {
  const t = await getTranslations('Policies');

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16 max-w-4xl">
      <h1 className="text-4xl md:text-5xl font-bold font-headline text-center mb-12">
        {t('title')}
      </h1>

      <div className="space-y-12">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-3xl">{t('termsTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <p>{t('termsIntro')}</p>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('ourRoleTitle')}</h3>
            <p>{t('ourRoleContent')}</p>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('sellerRespTitle')}</h3>
            <p>{t('sellerRespContent')}</p>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('buyerRespTitle')}</h3>
            <p>{t('buyerRespContent')}</p>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('prohibitedTitle')}</h3>
            <p>{t('prohibitedContent')}</p>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('adminRoleTitle')}</h3>
            <p>{t('adminRoleContent')}</p>
          </CardContent>
        </Card>

        <Separator />

        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-3xl">{t('privacyTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <p>{t('privacyIntro')}</p>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('howWeUseTitle')}</h3>
            <p>{t('howWeUseContent')}</p>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('dataSharingTitle')}</h3>
            <p>{t('dataSharingContent')}</p>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('dataSecurityTitle')}</h3>
            <p>{t('dataSecurityContent')}</p>
          </CardContent>
        </Card>

        <Separator />

        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-3xl">{t('cancellationTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <p>{t('cancellationIntro')}</p>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('cancellationTenantTitle')}</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>{t('cancellationTenantItem1')}</li>
              <li>{t('cancellationTenantItem2')}</li>
              <li>{t('cancellationTenantItem3')}</li>
            </ul>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('cancellationHostTitle')}</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>{t('cancellationHostItem1')}</li>
              <li>{t('cancellationHostItem2')}</li>
              <li>{t('cancellationHostItem3')}</li>
            </ul>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('modificationsTitle')}</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>{t('modificationsItem1')}</li>
              <li>{t('modificationsItem2')}</li>
            </ul>

            <h3 className="font-semibold text-lg text-foreground pt-2">{t('refundsTitle')}</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>{t('refundsItem1')}</li>
              <li>{t('refundsItem2')}</li>
            </ul>
            <h3 className="font-semibold text-lg text-foreground pt-2">{t('forceMajeureTitle')}</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>{t('forceMajeureItem1')}</li>
            </ul>
            <h3 className="font-semibold text-lg text-foreground pt-2">{t('generalProvisionsTitle')}</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>{t('generalProvisionsItem1')}</li>
            </ul>

          </CardContent>
        </Card>

        <Separator />

        {/* Disclaimer */}
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-3xl">{t('disclaimerTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <p>{t('disclaimerContent')}</p>
          </CardContent>
        </Card>

        <Separator />

        {/* Governing Law */}
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-3xl">{t('governingLawTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <p>{t('governingLawContent')}</p>
          </CardContent>
        </Card>

        <Separator />

        {/* Cookies Policy */}
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-3xl">{t('cookiesTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <p>{t('cookiesContent')}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
