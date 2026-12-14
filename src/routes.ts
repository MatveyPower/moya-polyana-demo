import { watch, type Ref } from "vue";
import { useEventListener } from "@vueuse/core";
import { levels } from "./sales";

const sections = ["tasks", "partners", "history"];
const tabs = ["today", "later", "done"];
type View = {
  page: Ref<number>;
  filter: Ref<number>;
  query: Ref<string>;
  staleOnly: Ref<boolean>;
  id: Ref<number>;
  mobile: Ref<boolean>;
  level: Ref<string>;
  calendar: Ref<boolean>;
  offset: Ref<number>;
};
// Keep routes in the fragment so Pages can serve every deep link using index.html.
export function useRoutes(
  view: View,
  exists: (id: number) => boolean,
  reset: () => void,
) {
  const {
    page,
    filter,
    query,
    staleOnly,
    id,
    mobile,
    level,
    calendar,
    offset,
  } = view;
  function path() {
    const base = calendar.value ? "calendar" : sections[page.value];
    if (mobile.value) return base + "/partner/" + id.value;
    return base;
  }
  function href() {
    const params = new URLSearchParams();
    if (page.value === 0 && filter.value) params.set("tab", tabs[filter.value]);
    if (page.value !== 0 && query.value) params.set("q", query.value);
    if (page.value === 1) {
      if (level.value) params.set("level", level.value);
      if (staleOnly.value) params.set("stale", "1");
      if (calendar.value && offset.value)
        params.set("week", String(offset.value));
    }
    return "#/" + path() + (params.size ? "?" + params : "");
  }
  function restore() {
    const [raw, search] = location.hash.slice(2).split("?");
    const [section, kind, token] = raw.split("/");
    const args = new URLSearchParams(search);
    reset();
    calendar.value = section === "calendar";
    page.value = calendar.value ? 1 : Math.max(0, sections.indexOf(section));
    filter.value =
      page.value === 0 ? Math.max(0, tabs.indexOf(args.get("tab") || "")) : 0;
    query.value = page.value ? args.get("q") || "" : "";
    const rank = args.get("level") || "";
    level.value = page.value === 1 && Object.hasOwn(levels, rank) ? rank : "";
    staleOnly.value = page.value === 1 && args.get("stale") === "1";
    const week = Number(args.get("week"));
    offset.value =
      calendar.value && Number.isInteger(week) && week <= 0 && week >= -5200
        ? week
        : 0;
    const selected = Number(token);
    mobile.value =
      kind === "partner" && /^\d+$/.test(token || "") && exists(selected);
    id.value = mobile.value ? selected : 0;
    if (location.hash !== href()) history.replaceState(null, "", href());
  }
  restore();
  useEventListener(window, "popstate", restore);
  watch(href, (url, old) => {
    if (location.hash === url) return;
    const sameScreen = old.split("?")[0] === url.split("?")[0];
    if (sameScreen && page.value !== 0) history.replaceState(null, "", url);
    else history.pushState(null, "", url);
  });
}
