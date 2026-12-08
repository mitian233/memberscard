import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import KubaiIcon from "@/components/icons/KubaiIcon.vue";
import { KUBAI_ICONS, type KubaiIconName } from "@/components/icons/kubaiIcons";

const iconNames = Object.keys(KUBAI_ICONS) as KubaiIconName[];

describe("KubaiIcon", () => {
  it.each(iconNames)(
    "renders static outline SVG for %s with inherited attributes",
    (name) => {
      const wrapper = mount(KubaiIcon, {
        props: { name, size: 18 },
        attrs: { class: "custom-icon" },
      });

      const svg = wrapper.get("svg");
      expect(svg.attributes("viewBox")).toBe("0 0 24 24");
      expect(svg.attributes("width")).toBe("18");
      expect(svg.attributes("height")).toBe("18");
      expect(svg.attributes("aria-hidden")).toBe("true");
      expect(svg.classes()).toContain("custom-icon");

      const definition = KUBAI_ICONS[name];
      const renderedPaths = wrapper.findAll("g > path");
      expect(renderedPaths).toHaveLength(definition.elements.length);

      definition.elements.forEach((element, index) => {
        const path = renderedPaths[index];
        expect(path.attributes("d")).toBe(element.d);
        if (element.solid) {
          expect(path.attributes("fill")).toBe("currentColor");
          expect(path.attributes("stroke")).toBeUndefined();
        } else {
          expect(path.attributes("fill")).toBe("none");
          expect(path.attributes("stroke")).toBe("currentColor");
          expect(path.attributes("stroke-width")).toBe("2");
          expect(path.attributes("stroke-linecap")).toBe("round");
          expect(path.attributes("stroke-linejoin")).toBe("round");
        }
      });
    },
  );

  it("scopes mask ids per instance for masked icons", () => {
    const wrapper = mount({
      components: { KubaiIcon },
      template:
        '<div><KubaiIcon name="sliders" /><KubaiIcon name="sliders" /></div>',
    });

    const icons = wrapper.findAllComponents(KubaiIcon);
    expect(icons).toHaveLength(2);

    const firstMasks = icons[0].findAll("mask").map((m) => m.attributes("id"));
    const secondMasks = icons[1].findAll("mask").map((m) => m.attributes("id"));

    expect(firstMasks).toHaveLength(3);
    expect(secondMasks).toHaveLength(3);
    expect(new Set([...firstMasks, ...secondMasks]).size).toBe(6);

    const firstRefs = icons[0]
      .findAll("g[mask]")
      .map((g) => g.attributes("mask"));
    expect(firstRefs).toEqual(firstMasks.map((id) => `url(#${id})`));
  });
});
