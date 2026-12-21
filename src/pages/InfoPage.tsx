import { Link } from "react-router";
import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  MapPin,
  Database,
  Users,
  ExternalLink,
  MessageSquare,
} from "lucide-react";
import { paths } from "../lib/routes";
import { source, localitySource, housingSource, topics } from "../lib/census";
import boundaries from "../lib/boundaries.json";
import "./info.css";

import { titles } from "../lib/routes";
const repo = "https://github.com/Boniface888/datalens-ghana";
const reports = [
  ["Population by region", "3C · Table 5.1", source],
  ["Urban population", "3C · Table 5.2", localitySource],
  [
    "Literacy (ages 6+)",
    "3D · Table 5.1",
    topics[1].url.split("#")[0] + "#page=54",
  ],
  ["Household size", "3K · Table 5.1", housingSource],
  [
    "Drinking water access",
    "3M · Table 5.3",
    "https://census2021.statsghana.gov.gh/gssmain/fileUpload/reportthemesub/Volume%203M_Water%20and%20Sanitation_240222a.pdf#page=65",
  ],
];
export function InfoLinks({
  page,
  close,
}: {
  page: number;
  close: () => void;
}) {
  function iconFor(index: number) {
    const Icon = [Users, BookOpen, MessageSquare, Database, Activity][index];
    return <Icon size={19} aria-hidden="true" />;
  }
  return (
    <div className="infoLinks">
      {titles.map((title, i) => (
        <Link
          key={title}
          onClick={close}
          aria-current={page === i + 5 ? "page" : undefined}
          to={paths[i + 5]}
        >
          {iconFor(i)}
          {title}
        </Link>
      ))}
    </div>
  );
}
function About() {
  return (
    <>
      <div className="infoCards">
        {[
          {
            icon: MapPin,
            title: "Explore a region",
            text: "Select a region on the map to see how many people live there and where it ranks nationally.",
            to: "/explore",
          },
          {
            icon: Users,
            title: "Compare regions",
            text: "Compare two to five regions and see the gap between their highest and lowest values.",
            to: "/compare",
          },
          {
            icon: Database,
            title: "Download data",
            text: "Select regions and columns, inspect variable definitions and export a CSV or JSON file.",
            to: "/data-explorer",
          },
        ].map(({ icon: Icon, title, text, to }) => (
          <Link className="sheet" key={to} to={to}>
            <Icon />
            <h2>
              {title} <ArrowUpRight size={17} />
            </h2>
            <p>{text}</p>
          </Link>
        ))}
      </div>
      <div className="infoCols">
        <article className="sheet">
          <h2>Behind the project</h2>
          <p>
            Boniface Simon built DataLens Ghana to make Ghana’s public
            statistics easier to explore. His background in Statistics with
            Computer Science at the University of Ghana brings together data
            analysis and web development.
          </p>
          <a href={repo}>View the project on GitHub ↗</a>
        </article>
        <article className="sheet">
          <h2>What the figures cover</h2>
          <p>
            DataLens Ghana is an independent project. The regional profiles use
            the 2021 census. The Economy page covers annual data from 2010 and
            selected monthly and quarterly releases. Each view shows its
            reference period.
          </p>
          <Link to="/methodology">Check sources and calculations →</Link>
        </article>
      </div>
    </>
  );
}
function Methods() {
  return (
    <div className="infoCols">
      <article className="sheet">
        <h2>How to read the figures</h2>
        <h3>Population and national share</h3>
        <p>
          Divide the regional count by the national count for the same measure
          and multiply by 100. For example, Ashanti’s 5,440,463 residents
          divided by Ghana’s 30,832,019 gives a 17.6% share.
        </p>
        <h3>Urban and rural shares</h3>
        <p>
          Each uses the regional population as its denominator. Rural population
          equals the regional total minus the urban count. Female population
          equals total population minus the male count.
        </p>
        <h3>Ranks and gaps</h3>
        <p>
          Rank 1 is the highest value. The comparison gap is the highest
          selected value minus the lowest. We report gaps between percentages in
          percentage points and calculate them before rounding.
        </p>
        <h3>Literacy and household size</h3>
        <p>
          The literacy rate covers people aged six and older. Average household
          size uses the household population, excluding people outside
          households. We display the published average to one decimal place.
        </p>
        <h3>Drinking water access</h3>
        <p>
          Basic service means an improved source within a 30-minute round trip.
          The water report covers 8,356,966 households. The housing report
          counts 8,365,174. We keep each table’s own denominator.
        </p>
      </article>
      <div>
        <article className="sheet">
          <h2>
            <BookOpen size={20} /> Census reports
          </h2>
          <p>Ghana Statistical Service · 2021 Population and Housing Census</p>
          {reports.map(([label, ref, url]) => (
            <a className="refLink" key={label} href={url}>
              <span>
                {label}
                <small>{ref}</small>
              </span>
              <ExternalLink size={15} />
            </a>
          ))}
        </article>
        <article className="sheet">
          <h2>Economic indicators</h2>
          <p>
            Annual series use World Development Indicators and the Bank of
            Ghana’s last policy decision each year. Changes between rates are
            percentage points. The daily exchange table shows cedis per unit of
            foreign currency. Monthly inflation and quarterly GDP growth compare
            each period with the same period a year earlier. The policy chart
            shows decisions by meeting. The weekday checks use Ghana Statistical
            Service headline CPI and quarterly GDP growth by production. GDP
            must agree with the expenditure figure. Revisions and gaps require
            review. The policy view checks the Bank of Ghana’s published rate
            and meeting history separately. The November 2026 decision comes
            from the Bank’s statement. A change on the homepage alone does not
            establish a meeting date. Weekly World Bank checks cover annual
            inflation, GDP growth, exchange rates and modelled unemployment.
            Revisions above one millionth of a unit or changes to the displayed
            two decimals require review. Year-end policy rates and food and
            non-food inflation are updated manually.
          </p>
          <Link to="/economy">View series definitions and sources →</Link>
          <h2 style={{ marginTop: 24 }}>Maps and updates</h2>
          <p>
            The regional boundaries are simplified for display. The map uses
            2021 data from <a href={boundaries.source}>geoBoundaries</a> based
            on ©{" "}
            <a href="https://www.openstreetmap.org/copyright">
              OpenStreetMap contributors
            </a>
            , projected to SVG under{" "}
            <a href="https://creativecommons.org/licenses/by-sa/2.0/">
              CC BY-SA 2.0
            </a>
            .
          </p>
          <p>
            Daily FX shows the trading date and the last successful check
            separately. The weekday check keeps the previous rates if validation
            fails. A warning appears after four full days without a newer
            trading date. Check the source report for revisions before citing a
            figure.
          </p>
          <Link to="/contact">Report a discrepancy →</Link>
        </article>
      </div>
    </div>
  );
}
function Contact() {
  const [kind, setKind] = useState("Data correction");
  const [message, setMessage] = useState("");
  const [copied, status] = useState("");
  const draft = kind + " — DataLens Ghana\n\n" + message.trim();
  const url =
    repo +
    "/issues/new?" +
    new URLSearchParams({
      title: kind + " — DataLens Ghana",
      body: message.trim(),
    });
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      status("Draft copied.");
    } catch {
      status("Select your message and copy it manually.");
    }
  }
  return (
    <div className="infoCols">
      <article className="sheet">
        <h2>
          <MessageSquare size={19} /> Prepare a report
        </h2>
        <label>
          Topic
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              status("");
            }}
          >
            {[
              "Data correction",
              "Website issue",
              "Dataset request",
              "General feedback",
            ].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Message
          <textarea
            rows={6}
            maxLength={700}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              status("");
            }}
            placeholder="Include the page, region and what you noticed."
          />
        </label>
        <p>
          Keep personal and confidential information out of public reports.
          Opening GitHub puts this draft in the link. You can review it before
          posting.
        </p>
        <div className="row">
          {message.trim() ? (
            <a
              className="btn primary"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              Review on GitHub <ArrowUpRight size={16} />
            </a>
          ) : (
            <button disabled className="btn">
              Review on GitHub
            </button>
          )}
          <button disabled={!message.trim()} className="btn" onClick={copy}>
            Copy draft
          </button>
        </div>
        <div role="status">{copied}</div>
      </article>
      <div>
        <article className="sheet">
          <h2>Reporting a data issue</h2>
          <p>
            Include the indicator, region, census year and displayed value. If
            you have a different figure, include its source and table number so
            the comparison can be checked.
          </p>
          <Link to="/methodology">Find the source tables →</Link>
        </article>
        <article className="sheet">
          <h2>Public feedback</h2>
          <p>
            GitHub requires an account to post. Your report will be visible to
            anyone once you submit it there. This page does not send email or
            save drafts.
          </p>
          <a href={repo + "/issues"}>Browse existing reports ↗</a>
        </article>
      </div>
    </div>
  );
}
export function InfoPage({ page }: { page: number }) {
  const i = page - 5;
  return (
    <div className="wrap information">
      <small>DATALENS GHANA</small>
      <h1>
        {
          [
            "About DataLens Ghana",
            "Sources and methodology",
            "Contact the project",
          ][i]
        }
      </h1>
      <p>
        {
          [
            "Explore the 2021 census, compare regions and download the figures behind the charts.",
            "Trace a number from a dashboard card to the census table it came from.",
            "Flag a possible error, request a dataset or share feedback with Boniface Simon.",
          ][i]
        }
      </p>
      {i === 0 ? <About /> : i === 1 ? <Methods /> : <Contact />}
    </div>
  );
}
