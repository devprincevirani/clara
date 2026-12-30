import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { allergenPhotos } from "@/config/pictures";
import type { AllergenGroup } from "@/generated/prisma/enums";
import { AllergenPicture } from "@/features/pictures/allergen-picture";
import styles from "./form.module.css";
import { toggle } from "./toggle";

/** In the order of the FSSAI list, as everywhere in Clara. */
const groups = Object.keys(allergenPhotos) as AllergenGroup[];

type AllergenChoiceProps = {
  value: AllergenGroup[];
  onChange: (value: AllergenGroup[]) => void;
};

/** Every allergen group as a photo that can be pressed. */
export function AllergenChoice({ value, onChange }: AllergenChoiceProps) {
  const t = useTranslations("staff.recordForm");
  const groupName = useTranslations("allergenGroups");

  return (
    <fieldset aria-describedby="allergens-hint">
      <legend>{t("allergens")}</legend>
      <p id="allergens-hint" className={styles.hint}>
        {t("allergensHint")}
      </p>
      <div className={styles.allergens}>
        {groups.map((group) => (
          <label key={group}>
            <input
              type="checkbox"
              checked={value.includes(group)}
              onChange={() => onChange(toggle(value, group))}
            />
            <span className={styles.photo}>
              <AllergenPicture group={group} />
              <Check aria-hidden strokeWidth={3.5} />
            </span>
            <span className={styles.groupName}>{groupName(group)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
