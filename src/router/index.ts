import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
} from "vue-router";

const cardEditorView = () => import("../views/CardEditorView.vue");

export const routes = [
  {
    path: "/",
    name: "home",
    component: cardEditorView,
    props: { initialTemplateId: "current" },
  },
  {
    path: "/old",
    name: "old",
    component: cardEditorView,
    props: { initialTemplateId: "legacy" },
  },
  {
    path: "/editor/current",
    redirect: "/",
  },
  {
    path: "/editor/legacy",
    redirect: "/old",
  },
] as const satisfies readonly RouteRecordRaw[];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default router;
