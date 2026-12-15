import { DataExplorer } from "./pages/DataExplorer";
import { Compare } from "./pages/Compare";
import { Dashboard } from "./pages/Dashboard";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Users,
  BookOpen,
  Droplets,
  MapPin,
  House,
  ChartColumn,
  Columns2,
  Database,
  Sun,
  Moon,
  Monitor,
  GraduationCap,
  Building2,
  Menu,
} from "lucide-react";
import { regions, topics, housingSource, localitySource } from "./lib/census";
const links = [
  "Home",
  "Dashboard",
  "Explore Ghana",
  "Compare",
  "Data Explorer",
];
const icons = [House, ChartColumn, MapPin, Columns2, Database];
import boundaries from "./lib/boundaries.json";
import { Explore } from "./pages/Explore";
function Ghana() {
  return (
    <svg className="ghana" viewBox="0 0 472 676" aria-hidden="true">
      <defs>
        <pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2.1" fill="currentColor" />
        </pattern>
        <pattern
          id="mobileDots"
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="10" cy="10" r="7" fill="currentColor" />
        </pattern>
        <pattern
          id="heroDots"
          width="40"
          height="40"
          patternUnits="userSpaceOnUse"
        >
          {Array.from({ length: 100 }, (_, i) => (
            <circle
              key={i}
              cx={2 + 4 * (i % 10) + Math.sin(i * 91) * 0.85}
              cy={2 + 4 * Math.floor(i / 10) + Math.cos(i * 14) * 0.85}
              r={1.45 + 0.36 * Math.sin(i * 35)}
              fill="currentColor"
            />
          ))}
        </pattern>
      </defs>
      <path d={boundaries.outline} fill="url(#dots)" fillRule="evenodd" />
    </svg>
  );
}
function Home({ open }: { open: (i: number) => void }) {
  const households = housingSource;
  const urban = "https://ghin.statsghana.gov.gh/population-and-society";
  return (
    <>
      <section className="hero">
        <div className="wrap heroGrid">
          <div>
            <small>GHANA • OPEN DATA</small>
            <h1>
              Explore Ghana
              <br />
              <em>through data.</em>
            </h1>
            <p>
              Compare regions and explore the numbers behind everyday life in
              Ghana.
            </p>
            <div className="row">
              <a className="btn primary" href="#1">
                Explore dashboard <ArrowUpRight />
              </a>
              <a className="btn" href="#4">
                Browse datasets
              </a>
            </div>
          </div>
          <div className="art">
            <svg
              className="contours"
              viewBox="0 0 800 470"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {Array.from({ length: 13 }, (_, i) => (
                <path
                  key={i}
                  d="M-20 520 C100 110 185 475 305 195 S510 260 615 65 S790 135 900 0"
                  transform={`translate(${i * 15 - 80} ${i * 20 - 80})`}
                />
              ))}
            </svg>
            <Ghana />
            <a href="#2" className="btn">
              Explore map <ArrowRight />
            </a>
          </div>
        </div>
      </section>
      <div className="wrap snapshot">
        <h2>
          National snapshot <span>2021 Census</span>
        </h2>
        <div className="grid4">
          {[
            {
              label: "Population",
              value: "30.8M",
              url: topics[0].url,
              Icon: Users,
            },
            {
              label: "Literacy rate",
              value: "69.8%",
              url: topics[1].url,
              Icon: BookOpen,
            },
            {
              label: "Urban population",
              value: "56.7%",
              url: urban,
              Icon: Building2,
            },
            {
              label: "Households",
              value: "8.37M",
              url: households,
              Icon: House,
            },
          ].map(({ label, value, url, Icon }) => {
            return (
              <a
                className="card"
                href={url}
                key={label}
                title="View Ghana Statistical Service source"
              >
                <Icon />
                <div>
                  {label}
                  <strong>{value}</strong>
                  <p>
                    {label === "Households"
                      ? "2021"
                      : label === "Literacy rate"
                        ? "2021 · Ages 6+"
                        : "2021"}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
        <h2>Explore by topic</h2>
        <div className="topics">
          {topics.map((t, i) => {
            const I = [Users, GraduationCap, Droplets][i];
            return (
              <button key={i} onClick={() => open(i)}>
                <I />
                {t.title}
                <ArrowRight />
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
function App() {
  const route = () => [1, 2, 3, 4].find((n) => location.hash === "#" + n) ?? 0;
  const [page, setPage] = useState(route),
    [theme, setTheme] = useState(
      document.documentElement.dataset.theme || "system",
    ),
    [selected, pick] = useState("Ashanti"),
    [comparison, compare] = useState(["Ashanti", "Greater Accra", "Northern"]),
    [topic, setTopic] = useState(0);
  useEffect(() => {
    function change() {
      setPage(route());
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  function open(i: number) {
    setTopic(i);
    location.hash = i ? "4" : "1";
  }
  function apply(t: string) {
    setTheme(t);
    if (t === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
    try {
      localStorage.setItem("datalens-theme", t);
    } catch {
      /* session only */
    }
  }
  const region = regions.find((r) => r.name === selected)!;
  return (
    <>
      <header>
        <div className="wrap row">
          <a href="#0" className="logo">
            <svg viewBox="0 0 52 52" width="46" fill="currentColor">
              <g stroke="currentColor" strokeWidth="5" strokeLinecap="round">
                <circle cx="22" cy="22" r="18" fill="none" />
                <path d="M35 35L47 47" />
              </g>
              <path d="M11 31v-7h6v7zm8 0V19h6v12zm8 0V13h6v18z" />
              <path
                fill="var(--ink)"
                d="M14 12l1.5 3 3.5.5-2.5 2.5.6 3.5L14 20l-3 1.5.5-3.5L9 15.5l3.5-.5z"
              />
            </svg>
            DataLens&nbsp;<em>Ghana</em>
          </a>
          <nav>
            {links.map((l, i) => {
              const I = icons[i];
              return (
                <a
                  key={l}
                  aria-current={page === i ? "page" : undefined}
                  href={"#" + i}
                >
                  <I />
                  <b>{l}</b>
                  <span>{["Home", "Stats", "Map", "Compare", "Data"][i]}</span>
                </a>
              );
            })}
          </nav>
          <div className="appearance">
            <button
              className="themeButton"
              popoverTarget="themeChoices"
              aria-label="Appearance"
            >
              <Moon className="night" />
              <Sun className="day" />
              <Menu className="mobileMenu" />
            </button>
            <div id="themeChoices" popover="auto">
              <div className="switch">
                {["system", "light", "dark"].map((t, i) => {
                  const I = [Monitor, Sun, Moon][i];
                  return (
                    <button
                      key={t}
                      aria-label={t + " theme"}
                      title={t + " theme"}
                      aria-pressed={theme === t}
                      onClick={() => {
                        apply(t);
                        document.getElementById("themeChoices")?.hidePopover();
                      }}
                    >
                      <I />
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </header>
      <main>
        {!page ? (
          <Home open={open} />
        ) : page === 1 ? (
          <Dashboard pick={pick} />
        ) : page === 3 ? (
          <Compare names={comparison} update={compare} />
        ) : page === 4 ? (
          <DataExplorer initial={topic} />
        ) : (
          <div className="wrap inner">
            <small>GHANA • 2021 CENSUS</small>
            <h1>{links[page]}</h1>

            {page === 2 && (
              <Explore
                region={region}
                pick={pick}
                add={() =>
                  compare(
                    [
                      selected,
                      ...comparison.filter((n) => n !== selected),
                    ].slice(0, 5),
                  )
                }
              />
            )}
          </div>
        )}
      </main>
      <footer className="wrap">
        <details>
          <summary>
            Source & methodology · Ghana Statistical Service, 2021
          </summary>
          <p>
            Historical census snapshot. No live updates. Population counts
            include all nationalities. Female counts equal total minus male
            counts. National shares use 30,832,019 as the denominator. Rankings
            use unrounded counts. Rural counts equal total population minus the
            urban population. Household counts use Volume 3K, Table 5.1.
          </p>
          {topics.map((t) => (
            <a className="btn" key={t.title} href={t.url}>
              {t.title} ↗
            </a>
          ))}
          <a className="btn" href={localitySource}>
            Locality ↗
          </a>
          <a className="btn" href={housingSource}>
            Households ↗
          </a>
          <p>
            Maps ©{" "}
            <a href="https://www.openstreetmap.org/copyright">
              OpenStreetMap contributors
            </a>{" "}
            via{" "}
            <a href={boundaries.source}>
              geoBoundaries gbOpen, Ghana ADM1 (2021)
            </a>
            . Simplified, projected to SVG ·{" "}
            <a href="https://creativecommons.org/licenses/by-sa/2.0/">
              CC BY-SA 2.0
            </a>
            .
          </p>
        </details>
      </footer>
    </>
  );
}
export default App;
