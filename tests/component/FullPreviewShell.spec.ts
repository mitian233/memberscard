import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, onMounted, ref } from "vue";
import FullPreviewShell from "@/components/editor/FullPreviewShell.vue";

const wrappers: VueWrapper[] = [];

function mountShell(
  slot: ReturnType<typeof h> | string = "预览内容",
): VueWrapper {
  const slotContent =
    typeof slot === "string" ? h("div", { innerHTML: slot }) : slot;
  const wrapper = mount(FullPreviewShell, {
    attachTo: document.body,
    slots: {
      default: () => slotContent,
    },
  });
  wrappers.push(wrapper);
  return wrapper;
}

function source(): string {
  return readFileSync(
    resolve(process.cwd(), "src/components/editor/FullPreviewShell.vue"),
    "utf8",
  );
}

function scopedStyle(): string {
  return source().match(/<style\s+scoped>([\s\S]*?)<\/style>/i)?.[1] ?? "";
}

afterEach(async () => {
  for (const wrapper of wrappers.splice(0)) {
    if (wrapper.exists()) {
      await wrapper.unmount();
    }
  }
});

describe("FullPreviewShell", () => {
  it("renders a dock mode switcher without any modal dialog and keeps slot mounted", () => {
    const wrapper = mountShell();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(wrapper.findAll(".full-preview-trigger")).toHaveLength(1);
    expect(wrapper.get(".dock-mode").text()).toBe("编辑模式");
    expect(wrapper.get(".full-preview-trigger").text()).toBe("完整预览");
    expect(wrapper.get(".dock-mode").attributes("aria-pressed")).toBe("true");
    expect(
      wrapper.get(".full-preview-trigger").attributes("aria-pressed"),
    ).toBe("false");
    expect(wrapper.get(".full-preview-shell").classes()).not.toContain(
      "is-expanded",
    );
    expect(wrapper.get(".full-preview-content").isVisible()).toBe(true);
    expect(wrapper.get(".island-dock").find(".full-preview-trigger").exists()).toBe(true);
    expect(scopedStyle()).not.toMatch(/position\s*:\s*fixed/i);
    expect(scopedStyle()).not.toMatch(/gradient/i);
  });

  it("toggles in-place expanded state and emits open/close once per transition", async () => {
    const wrapper = mountShell();
    const editButton = wrapper.get(".dock-mode");
    const fullButton = wrapper.get(".full-preview-trigger");

    await editButton.trigger("click");
    expect(wrapper.emitted("open")).toBeUndefined();
    expect(wrapper.emitted("close")).toBeUndefined();

    await fullButton.trigger("click");
    await nextTick();
    expect(wrapper.get(".full-preview-shell").classes()).toContain(
      "is-expanded",
    );
    expect(editButton.attributes("aria-pressed")).toBe("false");
    expect(fullButton.attributes("aria-pressed")).toBe("true");
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(wrapper.emitted("open")).toEqual([[]]);

    await fullButton.trigger("click");
    expect(wrapper.emitted("open")).toHaveLength(1);

    await editButton.trigger("click");
    await nextTick();
    expect(wrapper.get(".full-preview-shell").classes()).not.toContain(
      "is-expanded",
    );
    expect(editButton.attributes("aria-pressed")).toBe("true");
    expect(fullButton.attributes("aria-pressed")).toBe("false");
    expect(wrapper.emitted("close")).toEqual([[]]);
  });

  it("keeps one slotted subtree mounted across repeated mode switches", async () => {
    const mountCount = ref(0);
    const Probe = defineComponent({
      name: "PreviewProbe",
      setup() {
        onMounted(() => {
          mountCount.value += 1;
        });
        return () => h("div", { class: "preview-probe" }, "Canvas");
      },
    });
    const wrapper = mount(FullPreviewShell, {
      attachTo: document.body,
      slots: { default: () => h(Probe) },
    });
    wrappers.push(wrapper);
    await nextTick();
    const firstProbe = wrapper.get(".preview-probe").element;
    expect(mountCount.value).toBe(1);

    await wrapper.get(".full-preview-trigger").trigger("click");
    await nextTick();
    await wrapper.get(".dock-mode").trigger("click");
    await nextTick();
    await wrapper.get(".full-preview-trigger").trigger("click");
    await nextTick();
    expect(mountCount.value).toBe(1);
    expect(wrapper.get(".preview-probe").element).toBe(firstProbe);
    expect(wrapper.findAll(".preview-probe")).toHaveLength(1);
  });

  it("collapses expanded preview on Escape when no modal dialog is open and restores trigger focus", async () => {
    const wrapper = mountShell();
    const trigger = wrapper.get(".full-preview-trigger").element as HTMLElement;

    await wrapper.get(".full-preview-trigger").trigger("click");
    await nextTick();
    expect(wrapper.get(".full-preview-shell").classes()).toContain(
      "is-expanded",
    );

    const escape = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    await nextTick();
    await flushPromises();
    expect(wrapper.get(".full-preview-shell").classes()).not.toContain(
      "is-expanded",
    );
    expect(wrapper.emitted("close")).toEqual([[]]);
    expect(document.activeElement).toBe(trigger);

    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    document.body.append(dialog);
    await wrapper.get(".full-preview-trigger").trigger("click");
    await nextTick();
    const maskedEscape = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(maskedEscape);
    expect(maskedEscape.defaultPrevented).toBe(false);
    expect(wrapper.get(".full-preview-shell").classes()).toContain(
      "is-expanded",
    );
    dialog.remove();
  });

  it("includes sliding capsule thumb CSS and touch target / focus rules", () => {
    const css = scopedStyle();
    expect(css).toMatch(/\.dock-thumb\s*\{/);
    expect(css).toMatch(
      /\.dock-mode-group\[data-animate-thumb="true"\]\s*\.dock-thumb\s*\{[^}]*transition:/,
    );
    expect(css).toMatch(
      /\.dock-mode:focus-visible,\s*\.full-preview-trigger:focus-visible[^{}]*\{[^}]*outline:\s*(?!\s*none\b)\s*[^;}]+/,
    );
    expect(css).toMatch(
      /\.full-preview-trigger\s*\{[^}]*min-width:\s*44px[^}]*min-height:\s*44px/,
    );
  });
});
