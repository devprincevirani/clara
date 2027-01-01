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
    <section className="py-10 lg:py-32">
      <Container className="mb-5 lg:mb-14">
        <h2 className="text-title">{t("title")}</h2>
        <p className="mt-3 max-w-2xl text-lg text-ink-soft lg:mt-4 lg:text-xl">{t("intro")}</p>
        <p className="mt-2 max-w-2xl text-lg font-semibold lg:text-xl">
          {allergens("always")}
        </p>
      </Container>
      <ul className={styles.wall}>
        {groups.map((group) => (
          <li key={group} className={styles.tile}>
            <span className={styles.thumb}>
              <AllergenPicture
                group={group}
                crop="tile"
                sizes="(min-width: 64rem) 25vw, 3rem"
              />
            </span>
            <span className={styles.name}>{names(group)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
