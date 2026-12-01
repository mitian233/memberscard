import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick, type PropType } from "vue";
import { RouterView, createMemoryHistory, createRouter } from "vue-router";
import router, { routes } from "@/router";
import type { CanvasSyncRequest } from "@/composables/useCardEditor";
import type { CardCanvasController } from "@/fabric/cardCanvasController";
import type { CardDocument, CardTemplateDefinition } from "@/types/card";

const routerSource = readFileSync(
  resolve(process.cwd(), "src/router/index.ts"),
  "utf8",
);

const canvasStub = vi.hoisted(() => ({
  name: "FabricCardCanvas",
  props: {
    document: { type: Object as PropType<CardDocument>, required: true },
    template: {
      type: Object as PropType<CardTemplateDefinition>,
      required: true,
    },
    syncRequest: {
      type: Object as PropType<CanvasSyncRequest>,
      required: true,
    },
    controller: {
      type: Object as PropType<CardCanvasController>,
      required: false,
    },
    disabled: { type: Boolean, required: true },
    loading: { type: Boolean, required: true },
  },
  emits: [
    "ready",
    "resource-error",
    "change",
    "selection-change",
    "edit-cancel",
    "validation-error",
  ],
  template: "<div data-router-canvas />",
}));

vi.mock("@/components/editor/FabricCardCanvas.vue", () => ({
  default: canvasStub,
}));

const wrappers: VueWrapper[] = [];

function memoryRouter(initial?: string) {
  const history = createMemoryHistory();
  if (initial !== undefined) {
    history.replace(initial);
  }
  return createRouter({
    history,
    routes,
  });
}

async function mountAt(path: string): Promise<{
  router: ReturnType<typeof memoryRouter>;
  wrapper: VueWrapper;
}> {
  const testRouter = memoryRouter(path);
  const wrapper = mount(RouterView, {
    attachTo: document.body,
    global: {
      plugins: [testRouter],
    },
  });
  wrappers.push(wrapper);
  await testRouter.isReady();
  await nextTick();
  await flushPromises();
  return { router: testRouter, wrapper };
}

afterEach(async () => {
  for (const wrapper of wrappers.splice(0)) {
    if (wrapper.exists()) {
      await wrapper.unmount();
    }
  }
});

describe("Fabric editor routes", () => {
  it("routes / and /old directly to CardEditorView and redirects legacy /editor/* URLs", () => {
    expect(router).toBeDefined();
    expect(router.options.routes).toBe(routes);
    expect(routerSource).toMatch(
      /createWebHistory\(\s*import\.meta\.env\.BASE_URL\s*\)/,
    );
    expect(routerSource).not.toMatch(/createMemoryHistory\s*\(/);
    expect(routes.map((route) => route.path)).toEqual([
      "/",
      "/old",
      "/editor/current",
      "/editor/legacy",
    ]);

    const home = routes[0];
    const old = routes[1];
    expect(home.name).toBe("home");
    expect(old.name).toBe("old");
    expect(home.component).toBeTypeOf("function");
    expect(home.component).toBe(old.component);
    expect(home.props).toEqual({ initialTemplateId: "current" });
    expect(old.props).toEqual({ initialTemplateId: "legacy" });
    expect(home.redirect).toBeUndefined();
    expect(old.redirect).toBeUndefined();

    const editorCurrent = routes[2];
    const editorLegacy = routes[3];
    expect(editorCurrent.redirect).toBe("/");
    expect(editorLegacy.redirect).toBe("/old");
  });

  it("resolves / and /old route props exactly", () => {
    const testRouter = memoryRouter();
    const home = testRouter.resolve("/");
    const old = testRouter.resolve("/old");

    expect(home.name).toBe("home");
    expect(home.matched.at(-1)?.props.default).toEqual({
      initialTemplateId: "current",
    });
    expect(old.name).toBe("old");
    expect(old.matched.at(-1)?.props.default).toEqual({
      initialTemplateId: "legacy",
    });
  });

  it("mounts CardEditorView through RouterView with typed Canvas stub for / and /old", async () => {
    const current = await mountAt("/");
    expect(current.wrapper.find("[data-router-canvas]").exists()).toBe(true);
    expect(
      current.wrapper
        .get('[data-template="current"]')
        .attributes("aria-pressed"),
    ).toBe("true");
    expect(
      current.wrapper
        .get('[data-template="legacy"]')
        .attributes("aria-pressed"),
    ).toBe("false");

    await current.wrapper.unmount();
    const legacy = await mountAt("/old");
    expect(
      legacy.wrapper.get('[data-template="legacy"]').attributes("aria-pressed"),
    ).toBe("true");
    expect(
      legacy.wrapper
        .get('[data-template="current"]')
        .attributes("aria-pressed"),
    ).toBe("false");
  });

  it("redirects /editor/current and /editor/legacy to / and /old", async () => {
    for (const [entryPath, finalPath, activeTemplate] of [
      ["/editor/current", "/", "current"],
      ["/editor/legacy", "/old", "legacy"],
    ] as const) {
      const { router: testRouter, wrapper } = await mountAt(entryPath);
      expect(testRouter.currentRoute.value.path).toBe(finalPath);
      expect(
        wrapper
          .get(`[data-template="${activeTemplate}"]`)
          .attributes("aria-pressed"),
      ).toBe("true");
    }
  });

  it("leaves unknown paths unmatched without redirect or alias", async () => {
    const testRouter = memoryRouter();
    const resolved = testRouter.resolve("/missing-editor-route");
    expect(resolved.matched).toHaveLength(0);
    expect(resolved.name).toBeUndefined();
    await testRouter.push("/missing-editor-route");
    expect(testRouter.currentRoute.value.matched).toHaveLength(0);
    expect(testRouter.currentRoute.value.path).toBe("/missing-editor-route");
  });
});
