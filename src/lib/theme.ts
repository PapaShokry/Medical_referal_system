/** The theme choice lives in a cookie so the server can paint the first frame. */
export const THEME_COOKIE = "theme";

export const THEME_PREFERENCES = ["system", "light", "dark"] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export type AppliedTheme = "light" | "dark";

export function resolveTheme(value: string | undefined): ThemePreference {
  return value === "light" || value === "dark" ? value : "system";
}

/** The order the shell button steps through: the system first, then each theme. */
export function nextThemePreference(current: ThemePreference): ThemePreference {
  if (current === "system") return "light";
  if (current === "light") return "dark";
  return "system";
}

/**
 * What the page actually paints. Before the script runs the server cannot know
 * the system preference, so "system" renders light and the script corrects it
 * before the first paint.
 */
export function appliedTheme(preference: ThemePreference): AppliedTheme {
  return preference === "dark" ? "dark" : "light";
}

/**
 * Runs in the document head, before anything paints: reads the cookie, falls
 * back to the system preference, and keeps following the system while the
 * choice is still "system".
 */
export const THEME_INIT_SCRIPT = `(function(){try{
var m=document.cookie.match(/(?:^|; )theme=(light|dark|system)/);
var p=m?m[1]:"system";
var q=window.matchMedia("(prefers-color-scheme: dark)");
function apply(dark){document.documentElement.setAttribute("data-theme",dark?"dark":"light");document.documentElement.style.colorScheme=dark?"dark":"light";}
if(p==="system"){apply(q.matches);q.addEventListener("change",function(e){apply(e.matches);});}
else{apply(p==="dark");}
}catch(e){}})();`;
