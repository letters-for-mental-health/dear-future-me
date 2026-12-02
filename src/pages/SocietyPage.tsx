import { PageWrapper } from '../components/layout/PageWrapper';
import { SocietyLettersSection } from '../components/explore/SocietyLettersSection';

// /society: the society feed on its own page (editions with features.societyPage).
export function SocietyPage() {
  return (
    <PageWrapper>
      <div className="dfm-container max-w-3xl py-12 sm:py-16">
        <SocietyLettersSection asPage />
      </div>
    </PageWrapper>
  );
}
