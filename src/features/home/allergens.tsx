import { useTranslations } from "next-intl";
import { Container } from "@/components/layout/container";
import { allergenPhotos } from "@/config/pictures";
import { AllergenPicture } from "@/features/pictures/allergen-picture";
import type { AllergenGroup } from "@/generated/prisma/enums";
import styles from "./home.module.css";

const groups = Object.keys(allergenPhotos) as AllergenGroup[];

/** The foods behind the 8 groups that Clara looks for. */
export function Allergens() {
  const t = useTranslations("home.allergens");
  const names = useTranslations("allergenGroups");
  const allergens = useTranslations("result.allergens");

  return (
    <section className="py-20 lg:py-32">
      <Container className="mb-10 lg:mb-14">
        <h2 className="text-title">{t("title")}</h2>
        <p className="mt-4 max-w-2xl text-xl text-ink-soft">{t("intro")}</p>
        <p className="mt-2 max-w-2xl text-xl font-semibold">{allergens("always")}</p>
      </Container>
      <ul className={styles.wall}>
        {groups.map((group) => (
          <li key={group} className={styles.tile}>
            <AllergenPicture
              group={group}
              crop="tile"
              sizes="(min-width: 64rem) 25vw, 50vw"
            />
            <span className={styles.name}>{names(group)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
