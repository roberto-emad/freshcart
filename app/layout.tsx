import { Preferences } from "./Preferences";
import "@fontsource-variable/dm-sans/index.css";
import "./style.css";
import "./ui.css";
export const metadata = {
  title: "FreshCart | Shop online",
  description: "Fashion, electronics and more in Egypt",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const el=document.documentElement;el.dataset.theme=localStorage.theme||"light";if(localStorage.lang==="ar"){el.dir="rtl";el.lang="ar"}}catch{}`,
          }}
        />
      </head>
      <body>
        <Preferences>{children}</Preferences>
      </body>
    </html>
  );
}

import "./front.css";
import "./checkout.css";

import "./preferences.css";
import "@fontsource-variable/noto-sans-arabic/index.css";

import "./shopping.css";
