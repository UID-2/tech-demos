export const THEME_IDS = ["dark", "light", "green", "amber"] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export type TerminalTheme = {
  id: ThemeId;
  label: string;
  background: string;
  foreground: string;
  dim: string;
  red: string;
  cursor: string;
  titlebar: string;
  border: string;
};

export const THEMES: Record<ThemeId, TerminalTheme> = {
  dark: {
    id: "dark",
    label: "Dark",
    background: "#0d1117",
    foreground: "#e6edf3",
    dim: "rgba(230, 237, 243, 0.5)",
    red: "#ff7b72",
    cursor: "#e6edf3",
    titlebar: "#161b22",
    border: "#30363d",
  },
  light: {
    id: "light",
    label: "Light",
    background: "#f6f8fa",
    foreground: "#1f2328",
    dim: "rgba(31, 35, 40, 0.5)",
    red: "#cf222e",
    cursor: "#1f2328",
    titlebar: "#eaeef2",
    border: "#d0d7de",
  },
  green: {
    id: "green",
    label: "Green phosphor",
    background: "#031405",
    foreground: "#39ff14",
    dim: "rgba(57, 255, 20, 0.5)",
    red: "#b6ff7a",
    cursor: "#39ff14",
    titlebar: "#06240a",
    border: "#1f6b24",
  },
  amber: {
    id: "amber",
    label: "Amber",
    background: "#1a1004",
    foreground: "#ffbf00",
    dim: "rgba(255, 191, 0, 0.5)",
    red: "#ff8a3d",
    cursor: "#ffbf00",
    titlebar: "#2a1a06",
    border: "#8a5a12",
  },
};

export function isThemeId(value: string): value is ThemeId {
  return (THEME_IDS as readonly string[]).includes(value);
}
