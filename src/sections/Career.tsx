import Section from "../components/Section";
import CertificationStrip from "../components/CertificationStrip";
import CareerDeck from "../components/CareerDeck";
import CareerTabs from "../components/CareerTabs";
import { PHONE_QUERY, useMediaQuery } from "../hooks/useMediaQuery";
import { useI18n } from "../i18n/context";

/**
 * Career and studies. On tablets and desktops, two stacks of cards (professional on the left, academic on the right)
 * driven by a year scrubber on the central axis, see CareerDeck. On phones (below md) three tabs, see CareerTabs.
 * Either way the courses and certifications follow below.
 */
export default function Career({ id }: { id?: string }) {
  const { t } = useI18n();
  const phone = useMediaQuery(PHONE_QUERY);

  if (phone) {
    return (
      <Section id={id} title={t.career.title}>
        <CareerTabs />
      </Section>
    );
  }

  return (
    <Section id={id} title={t.career.title}>
      <CareerDeck />
      <CertificationStrip />
    </Section>
  );
}
