"use client";
import { createContext, useContext, useState, useEffect } from "react";
import { Moon, Sun, Globe } from "lucide-react";
import { arabic } from "./arabic";
const Settings = createContext({
  ar: false,
  dark: false,
  language: () => {},
  theme: () => {},
});
export function Preferences({ children }: { children: React.ReactNode }) {
  const [ar, setAr] = useState(false),
    [dark, setDark] = useState(false);
  useEffect(() => {
    setAr(localStorage.lang === "ar");
    setDark(localStorage.theme === "dark");
  }, []);
  function language() {
    const lang = ar ? "en" : "ar";
    localStorage.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = ar ? "ltr" : "rtl";
    setAr(!ar);
  }
  function theme() {
    const value = dark ? "light" : "dark";
    localStorage.theme = value;
    document.documentElement.dataset.theme = value;
    setDark(!dark);
  }
  useEffect(() => {
    document.title = ar
      ? "FreshCart | تسوّق أونلاين"
      : "FreshCart | Shop online";
  }, [ar]);
  return (
    <Settings.Provider value={{ ar, dark, language, theme }}>
      {children}
    </Settings.Provider>
  );
}
export function useLocale() {
  const { ar } = useContext(Settings);
  return {
    ar,
    formatPrice: (n: number) =>
      ar
        ? n.toLocaleString("ar-EG", { maximumFractionDigits: 2 }) + " ج.م"
        : money(n),
    tr: (text: string) =>
      ar ? (Object.hasOwn(arabic, text) ? arabic[text] : text) : text,
  };
}
export function Switches() {
  const { dark, language, theme } = useContext(Settings);
  const { ar, tr } = useLocale();
  return (
    <div className="switches">
      <button onClick={language} lang={ar ? "en" : "ar"}>
        <Globe size={15} />
        {ar ? "English" : "العربية"}
      </button>
      <button
        onClick={theme}
        aria-label={tr(dark ? "Light mode" : "Dark mode")}
      >
        {dark ? <Sun size={17} /> : <Moon size={17} />}
      </button>
    </div>
  );
}

import { money, type Product } from "./models";

const terms: [RegExp, string][] = [
  [/headphone|buds|earphone/i, "سماعات صوتيات سماعة"],
  [/shoes|sneaker|boots|softride/i, "أحذية احذية حذاء كوتشي"],
  [/laptop|ideapad/i, "لابتوب لاب توب حاسوب كمبيوتر"],
  [/camera/i, "كاميرا كاميرات"],
  [/hoodie/i, "هودي سويت شيرت"],
  [/shirt/i, "قميص تيشيرت تي شيرت"],
  [/shawl/i, "شال طرحة"],
  [/television|\btv\b/i, "تلفزيون شاشة"],
];
export function matchesProduct(p: Product, q: string) {
  return [
    p.title,
    p.brand?.name,
    p.category?.name,
    arabic[p.category?.name],
    ...terms.filter(([re]) => re.test(p.title)).map(([, word]) => word),
  ]
    .join(" ")
    .toLowerCase()
    .includes(q.trim().toLowerCase());
}
