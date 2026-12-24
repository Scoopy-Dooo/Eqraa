"use client";
import { useState } from "react";
import { Avatar } from "./Avatar";
import { Btn } from "@/components/Btn";
import {
  stringifyAvatarConfig,
  type AvatarConfig,
  type TopType, type HairColor, type FacialHairType,
  type AccessoriesType, type ClotheType, type ClotheColor,
  type EyeType, type EyebrowType, type MouthType, type SkinColor,
  AVATAR_LABELS,
} from "@/lib/avataaars";

interface Props {
  initialConfig: AvatarConfig;
  gender: "male" | "female";
  onSave: (avatarKey: string) => void;
  onCancel: () => void;
  saving?: boolean;
  error?: string;
}

// ── Option lists ───────────────────────────────────────────────────────────────
const MALE_TOP: TopType[] = [
  "NoHair","ShortHairShortFlat","ShortHairShortWaved","ShortHairTheCaesar",
  "ShortHairSides","ShortHairDreads01","ShortHairDreads02","ShortHairFrizzle",
  "ShortHairShaggyMullet","ShortHairShortCurly","ShortHairShortRound",
  "ShortHairTheCaesarSidePart","Hat","Turban","WinterHat1","WinterHat2",
  "WinterHat3","WinterHat4","Eyepatch",
];
const FEMALE_TOP: TopType[] = [
  "LongHairStraight","LongHairBigHair","LongHairBob","LongHairBun",
  "LongHairCurly","LongHairCurvy","LongHairDreads","LongHairFrida",
  "LongHairFro","LongHairFroBand","LongHairNotTooLong","LongHairShavedSides",
  "LongHairMiaWallace","LongHairStraight2","LongHairStraightStrand",
  "Hijab","WinterHat1","WinterHat2","WinterHat3","WinterHat4","NoHair",
];
const HAIR_COLORS: HairColor[]       = ["Black","Brown","BrownDark","Auburn","Blonde","BlondeGolden","Red","PastelPink","Blue","Platinum","SilverGray"];
const FACIAL_HAIR: FacialHairType[]  = ["Blank","BeardLight","BeardMedium","BeardMagestic","MoustacheFancy","MoustacheMagnum"];
const ACCESSORIES: AccessoriesType[] = ["Blank","Kurt","Prescription01","Prescription02","Round","Sunglasses","Wayfarers"];
const CLOTHES: ClotheType[]          = ["BlazerShirt","BlazerSweater","CollarSweater","GraphicShirt","Hoodie","Overall","ShirtCrewNeck","ShirtScoopNeck","ShirtVNeck"];
const CLOTHE_COLORS: ClotheColor[]   = ["Black","Blue01","Blue02","Blue03","Gray01","Gray02","Heather","PastelBlue","PastelGreen","PastelOrange","PastelRed","PastelYellow","Pink","Red","White"];
const EYES: EyeType[]                = ["Default","Close","Cry","Dizzy","EyeRoll","Happy","Hearts","Side","Squint","Surprised","Wink","WinkWacky"];
const EYEBROWS: EyebrowType[]        = ["Default","Angry","AngryNatural","DefaultNatural","FlatNatural","RaisedExcited","RaisedExcitedNatural","SadConcerned","SadConcernedNatural","UnibrowNatural","UpDown","UpDownNatural"];
const MOUTHS: MouthType[]            = ["Smile","Default","Concerned","Disbelief","Eating","Grimace","Sad","ScreamOpen","Serious","Tongue","Twinkle","Vomit"];
const SKIN_COLORS: SkinColor[]       = ["Tanned","Yellow","Pale","Light","Brown","DarkBrown","Black"];

/** Colour swatches for skinColor and hairColor — small circles instead of avatar thumbnails. */
const SKIN_HEX: Record<SkinColor, string> = {
  Tanned: "#FD9841", Yellow: "#F8D25C", Pale: "#FDDBB4", Light: "#EDB98A",
  Brown: "#D08B5B", DarkBrown: "#AE5D29", Black: "#614335",
};
const HAIR_HEX: Record<HairColor, string> = {
  Auburn: "#A55728", Black: "#2C1B18", Blonde: "#B58143", BlondeGolden: "#D6B370",
  Brown: "#724133", BrownDark: "#4A312C", PastelPink: "#F59797", Blue: "#6195ED",
  Platinum: "#ECDCBF", Red: "#C93305", SilverGray: "#E8E1E1",
};
const CLOTHE_HEX: Record<ClotheColor, string> = {
  Black: "#262e33", Blue01: "#65c9ff", Blue02: "#5199e4", Blue03: "#25557c",
  Gray01: "#e6e6e6", Gray02: "#929598", Heather: "#b7c1db", PastelBlue: "#b1e2ff",
  PastelGreen: "#a7ffc4", PastelOrange: "#ffd972", PastelRed: "#ffafb9",
  PastelYellow: "#ffffb1", Pink: "#ff488e", Red: "#ff5c5c", White: "#ffffff",
};

// ── Sub-components ─────────────────────────────────────────────────────────────

/** Renders a small avatar for each option in a scrollable horizontal strip. */
function AvatarStrip<T extends string>({
  label, options, value, base, field, onChange,
}: {
  label: string;
  options: T[];
  value: T | undefined;
  base: AvatarConfig;
  field: keyof AvatarConfig;
  onChange: (v: T) => void;
}) {
  const labels = AVATAR_LABELS[field] ?? {};
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex gap-2 overflow-x-auto pb-1 snap-x">
        {options.map((opt) => {
          const cfg = { ...base, [field]: opt, avatarStyle: "Circle" as const };
          const selected = opt === value;
          return (
            <button
              key={opt}
              type="button"
              title={labels[opt] ?? opt}
              aria-label={labels[opt] ?? opt}
              aria-pressed={selected}
              onClick={() => onChange(opt)}
              className={`shrink-0 snap-start rounded-full p-0.5 transition-all focus:outline-none
                ${selected
                  ? "ring-2 ring-primary ring-offset-2 scale-110"
                  : "ring-1 ring-line hover:ring-primary/40 hover:scale-105"}`}
            >
              <Avatar k={JSON.stringify(cfg)} size={48} />
            </button>
          );
        })}
      </div>
      {value && <p className="text-xs text-muted text-center">{labels[value] ?? value}</p>}
    </div>
  );
}

/** Colour swatch strip — no avatar image needed, just a coloured circle. */
function ColorStrip<T extends string>({
  label, options, value, hexMap, labelMap, onChange,
}: {
  label: string;
  options: T[];
  value: T | undefined;
  hexMap: Record<string, string>;
  labelMap: Record<string, string>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = opt === value;
          return (
            <button
              key={opt}
              type="button"
              title={labelMap[opt] ?? opt}
              aria-label={labelMap[opt] ?? opt}
              aria-pressed={selected}
              onClick={() => onChange(opt)}
              style={{ background: hexMap[opt] ?? "#ccc" }}
              className={`size-8 rounded-full border-2 transition-all focus:outline-none
                ${selected ? "border-primary scale-125 shadow-md" : "border-transparent hover:scale-110 hover:border-primary/40"}`}
            />
          );
        })}
      </div>
      {value && <p className="text-xs text-muted">{labelMap[value] ?? value}</p>}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function AvatarBuilder({ initialConfig, gender, onSave, onCancel, saving = false, error }: Props) {
  const [config, setConfig] = useState<AvatarConfig>(initialConfig);
  const topOptions = gender === "male" ? MALE_TOP : FEMALE_TOP;
  const hairLabels = AVATAR_LABELS.hairColor ?? {};
  const skinLabels = AVATAR_LABELS.skinColor ?? {};
  const clotheColorLabels = AVATAR_LABELS.clotheColor ?? {};

  const noHairTop = ["NoHair", "Hijab", "Turban", "Hat", "WinterHat1", "WinterHat2", "WinterHat3", "WinterHat4", "Eyepatch"];
  const showHairColor = !noHairTop.includes(config.topType ?? "");

  function set<K extends keyof AvatarConfig>(k: K, v: AvatarConfig[K]) {
    setConfig((c) => ({ ...c, [k]: v }));
  }

  return (
    <div className="flex flex-col gap-5">
      {/* ── Live preview ── */}
      <div className="flex justify-center">
        <div className="relative">
          <Avatar k={stringifyAvatarConfig({ ...config, avatarStyle: "Circle" })} size={120} />
          <span className="absolute -bottom-1 -end-1 rounded-full bg-primary px-2 py-0.5 text-xs text-on-primary">
            معاينة
          </span>
        </div>
      </div>

      {/* ── Scrollable options ── */}
      <div className="max-h-[55vh] overflow-y-auto space-y-6 px-1 pb-2">

        {/* Skin color — swatches */}
        <ColorStrip
          label="لون البشرة"
          options={SKIN_COLORS}
          value={config.skinColor}
          hexMap={SKIN_HEX}
          labelMap={skinLabels}
          onChange={(v) => set("skinColor", v)}
        />

        {/* Hair / head — avatar thumbnails */}
        <AvatarStrip
          label={gender === "male" ? "الشعر / القبعة" : "الشعر / الحجاب"}
          options={topOptions}
          value={config.topType}
          base={config}
          field="topType"
          onChange={(v) => set("topType", v)}
        />

        {/* Hair color — swatches (hidden for covered/hat tops) */}
        {showHairColor && (
          <ColorStrip
            label="لون الشعر"
            options={HAIR_COLORS}
            value={config.hairColor}
            hexMap={HAIR_HEX}
            labelMap={hairLabels}
            onChange={(v) => set("hairColor", v)}
          />
        )}

        {/* Facial hair (males only) */}
        {gender === "male" && (
          <AvatarStrip
            label="اللحية / الشارب"
            options={FACIAL_HAIR}
            value={config.facialHairType}
            base={config}
            field="facialHairType"
            onChange={(v) => set("facialHairType", v)}
          />
        )}

        {/* Accessories */}
        <AvatarStrip
          label="النظارة / الإكسسوار"
          options={ACCESSORIES}
          value={config.accessoriesType}
          base={config}
          field="accessoriesType"
          onChange={(v) => set("accessoriesType", v)}
        />

        {/* Eyes */}
        <AvatarStrip
          label="العيون"
          options={EYES}
          value={config.eyeType}
          base={config}
          field="eyeType"
          onChange={(v) => set("eyeType", v)}
        />

        {/* Eyebrows */}
        <AvatarStrip
          label="الحواجب"
          options={EYEBROWS}
          value={config.eyebrowType}
          base={config}
          field="eyebrowType"
          onChange={(v) => set("eyebrowType", v)}
        />

        {/* Mouth */}
        <AvatarStrip
          label="الفم"
          options={MOUTHS}
          value={config.mouthType}
          base={config}
          field="mouthType"
          onChange={(v) => set("mouthType", v)}
        />

        {/* Clothes */}
        <AvatarStrip
          label="الملابس"
          options={CLOTHES}
          value={config.clotheType}
          base={config}
          field="clotheType"
          onChange={(v) => set("clotheType", v)}
        />

        {/* Clothes color */}
        <ColorStrip
          label="لون الملابس"
          options={CLOTHE_COLORS}
          value={config.clotheColor}
          hexMap={CLOTHE_HEX}
          labelMap={clotheColorLabels}
          onChange={(v) => set("clotheColor", v)}
        />
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="flex gap-3">
        <Btn
          busy={saving}
          onClick={() => onSave(stringifyAvatarConfig({ ...config, avatarStyle: "Circle" }))}
          className="flex-1 min-h-11 rounded-xl bg-primary text-on-primary font-semibold disabled:opacity-50"
        >
          حفظ
        </Btn>
        <Btn onClick={onCancel} className="flex-1 min-h-11 rounded-xl border border-line font-semibold">
          إلغاء
        </Btn>
      </div>
    </div>
  );
}
