export type KubaiIconName =
  | "maximize"
  | "user"
  | "sliders"
  | "rotate-ccw"
  | "image-plus"
  | "copy"
  | "download"
  | "arrow-left-right"
  | "x";

export interface KubaiIconMask {
  readonly id: string;
  readonly paths: readonly string[];
}

export interface KubaiIconElement {
  readonly d: string;
  readonly mask?: string;
  readonly solid?: boolean;
}

export interface KubaiIconDefinition {
  readonly masks?: readonly KubaiIconMask[];
  readonly elements: readonly KubaiIconElement[];
}

const COPY_FRONT_BOX =
  "M9 13.05C9 11.378 9 10.318 9.659 9.659C10.318 9 11.378 9 13.05 9L15.95 9C17.622 9 18.682 9 19.341 9.659C20 10.318 20 11.378 20 13.05L20 15.95C20 17.622 20 18.682 19.341 19.341C18.682 20 17.622 20 15.95 20L13.05 20C11.378 20 10.318 20 9.659 19.341C9 18.682 9 17.622 9 15.95Z";
const COPY_BACK_BOX =
  "M4 8.05C4 6.378 4 5.318 4.659 4.659C5.318 4 6.378 4 8.05 4L10.95 4C12.622 4 13.682 4 14.341 4.659C15 5.318 15 6.378 15 8.05L15 10.95C15 12.622 15 13.682 14.341 14.341C13.682 15 12.622 15 10.95 15L8.05 15C6.378 15 5.318 15 4.659 14.341C4 13.682 4 12.622 4 10.95Z";

const SLIDERS_KNOB_TOP =
  "M13.25 7A2.75 2.75 0 1 1 18.75 7A2.75 2.75 0 1 1 13.25 7Z";
const SLIDERS_KNOB_BOTTOM =
  "M5.25 17A2.75 2.75 0 1 1 10.75 17A2.75 2.75 0 1 1 5.25 17Z";

/**
 * Static outline icons (stroke 2, 24x24 grid) exported from kubai-icons/styles/line.
 */
export const KUBAI_ICONS: Record<KubaiIconName, KubaiIconDefinition> = {
  "arrow-left-right": {
    elements: [
      { d: "M20 8L4 8M8 12L4 8L8 4" },
      { d: "M4 16L20 16M16 12L20 16L16 20" },
    ],
  },
  x: {
    elements: [{ d: "M6 6L18 18M18 6L6 18" }],
  },
  maximize: {
    elements: [
      { d: "M10 4L4 4L4 10M4 4L10.25 10.25" },
      { d: "M14 20L20 20L20 14M20 20L13.75 13.75" },
    ],
  },
  user: {
    elements: [
      {
        d: "M8.125 7.5A3.875 3.875 0 1 1 15.875 7.5A3.875 3.875 0 1 1 8.125 7.5Z",
      },
      {
        d: "M5 18.889C5 16.741 6.741 15 8.889 15L15.111 15C17.259 15 19 16.741 19 18.889L19 18.889C19 19.503 18.503 20 17.889 20L6.111 20C5.497 20 5 19.503 5 18.889Z",
      },
    ],
  },
  sliders: {
    masks: [
      { id: "m0", paths: [SLIDERS_KNOB_TOP, SLIDERS_KNOB_BOTTOM] },
      { id: "m1", paths: [SLIDERS_KNOB_TOP, SLIDERS_KNOB_BOTTOM] },
      { id: "m2", paths: [SLIDERS_KNOB_BOTTOM] },
    ],
    elements: [
      { d: "M4 7L20 7", mask: "m0" },
      { d: "M4 17L20 17", mask: "m1" },
      { d: SLIDERS_KNOB_TOP, mask: "m2" },
      { d: SLIDERS_KNOB_BOTTOM },
    ],
  },
  "rotate-ccw": {
    elements: [
      { d: "M4.529 13.05A7.75 7.75 0 1 0 7.805 6.027" },
      { d: "M11.111 7.175L7.805 6.027L8.953 2.72" },
    ],
  },
  "image-plus": {
    elements: [
      {
        d: "M12.75 19L8.4 19C6.171 19 4.757 19 3.879 18.121C3 17.243 3 15.829 3 13.6L3 10.4C3 8.171 3 6.757 3.879 5.879C4.757 5 6.171 5 8.4 5L15.6 5C17.829 5 19.243 5 20.121 5.879C21 6.757 21 8.171 21 10.4",
      },
      { d: "M7.287 19A11.6 11.6 0 0 1 11.512 14.565" },
      {
        d: "M6.4 10.08A1.68 1.68 0 1 1 9.76 10.08A1.68 1.68 0 1 1 6.4 10.08Z",
        solid: true,
      },
      { d: "M18 13L18 19M15 16L21 16" },
    ],
  },
  copy: {
    masks: [{ id: "m0", paths: [COPY_FRONT_BOX] }],
    elements: [
      { d: COPY_BACK_BOX, mask: "m0" },
      { d: COPY_FRONT_BOX },
    ],
  },
  download: {
    elements: [
      {
        d: "M4 14.25V17.25A2.75 2.75 0 0 0 6.75 20H17.25A2.75 2.75 0 0 0 20 17.25V14.25",
      },
      { d: "M12 4L12 15.6" },
      { d: "M7 10.6L12 15.6L17 10.6" },
    ],
  },
};
