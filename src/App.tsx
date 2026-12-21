import { Link, useLocation, useNavigate } from "react-router";
import {
  comparisonNames,
  comparisonUrl,
  destination,
  paths,
  titles,
  remembered,
  regionName,
  slug,
  remember,
} from "./lib/routes";
import { DataExplorer } from "./pages/DataExplorer";
import { Compare } from "./pages/Compare";
import { Dashboard } from "./pages/Dashboard";
import { useState, useEffect, lazy, Suspense } from "react";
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
  TrendingUp,
  GraduationCap,
  Building2,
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
import "./pages/economy.css";
const DataStatus = lazy(() => import("./pages/DataStatus"));
const Economy = lazy(async () => ({ default: (await import("./pages/Economy")).Economy }));
import { SiteMenu } from "./pages/SiteMenu";
import { InfoPage } from "./pages/InfoPage";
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
              <Link className="btn primary" to={paths[1]}>
                Explore dashboard <ArrowUpRight />
              </Link>
              <Link className="btn" to={paths[4]}>
                Browse datasets
              </Link>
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
            <Link to={paths[2]} className="btn">
              Explore map <ArrowRight />
            </Link>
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
          <button onClick={() => open(3)}>
            <TrendingUp />
            Economy
            <ArrowRight />
          </button>
        </div>
      </div>
    </>
  );
}
function App() {
  const current = useLocation();
  const navigate = useNavigate();
  const path = current.pathname.replace(/\/$/, "") || "/";
  const page = paths.indexOf(path);
  useEffect(() => {
    document.title =
      (page === 0
        ? "Explore Ghana Through Data"
        : (links[page] ?? titles[page - 5] ?? "Page not found")) +
      " | DataLens Ghana";
    window.scrollTo(0, 0);
  }, [current.key, page]);
  return (
    <Screen
      key={current.key}
      page={page}
      open={(i) =>
        navigate(
          i === 3
            ? destination("/economy")
            : i
              ? "/data-explorer?dataset=" + (i === 1 ? "literacy" : "water")
              : "/dashboard",
        )
      }
    />
  );
}
function Screen({ page, open }: { page: number; open: (i: number) => void }) {
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || "system",
  );
  const [selected, pick] = useState(
    () =>
      regionName(new URLSearchParams(location.search).get("region")) ??
      "Ashanti",
  );
  const [comparison, compare] = useState(() =>
    comparisonNames(
      new URLSearchParams(
        page === 3 ? location.search : remembered("/compare"),
      ),
    ),
  );
  const navigate = useNavigate();
  function selectMap(name: string) {
    const params = new URLSearchParams(remembered("/explore"));
    params.set("region", slug(name));
    params.delete("zoom");
    remember("/explore", params.toString());
    pick(name);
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
          <SiteMenu page={page} />
          <Link to={paths[0]} className="logo">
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
          </Link>
          <nav aria-label="Main">
            {links.map((l, i) => {
              const I = icons[i];
              return (
                <Link
                  key={l}
                  aria-current={page === i ? "page" : undefined}
                  to={destination(paths[i])}
                  onClick={(e) => {
                    if (
                      i === page &&
                      !e.ctrlKey &&
                      !e.metaKey &&
                      !e.shiftKey &&
                      !e.altKey
                    ) {
                      e.preventDefault();
                      window.scrollTo(0, 0);
                    }
                  }}
                >
                  <I />
                  <b>{l}</b>
                  <span>{["Home", "Stats", "Map", "Compare", "Data"][i]}</span>
                </Link>
              );
            })}
          </nav>
          <div className="appearance">
            <button
              className="themeButton"
              popoverTarget="themeChoices"
              aria-label="Choose theme"
            >
              <Moon className="night" />
              <Sun className="day" />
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
        {page === -1 ? (
          <div className="wrap inner">
            <h1>Page not found</h1>
            <Link className="btn primary" to="/">
              Return home
            </Link>
          </div>
        ) : page === 8 ? (
          <Suspense fallback={<p className="wrap" role="status">Loading economic trends…</p>}>
            <Economy />
          </Suspense>
        ) : page === 9 ? (
          <Suspense fallback={<p className="wrap" role="status">Loading data status…</p>}>
            <DataStatus />
          </Suspense>
        ) : page >= 5 ? (
          <InfoPage page={page} />
        ) : !page ? (
          <Home open={open} />
        ) : page === 1 ? (
          <Dashboard pick={selectMap} />
        ) : page === 3 ? (
          <Compare names={comparison} update={compare} />
        ) : page === 4 ? (
          <DataExplorer />
        ) : (
          <div className="wrap inner">
            <small>GHANA • 2021 CENSUS</small>
            <h1>{links[page]}</h1>

            {page === 2 && (
              <Explore
                region={region}
                pick={pick}
                comparison={comparison}
                update={(names) =>
                  navigate(
                    comparisonUrl(
                      names,
                      new URLSearchParams(remembered("/compare")).get(
                        "indicator",
                      ) ?? "urban",
                    ),
                  )
                }
              />
            )}
          </div>
        )}
      </main>
      <footer className="wrap">
        <div className="infoFooter">
          <Link to="/">DataLens Ghana</Link>
        </div>
        <details>
          <summary>
            Source & methodology · Ghana Statistical Service, 2021
          </summary>
          <p>
            Historical snapshots. No live updates. For annual economic series
            see the sources on the Economy page. Population counts include all
            nationalities. Female counts equal total minus male counts. National
            shares use 30,832,019 as the denominator. Rankings use unrounded
            counts. Rural counts equal total population minus the urban
            population. Household counts use Volume 3K, Table 5.1.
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
