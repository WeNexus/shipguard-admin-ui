import { useState, type CSSProperties, type ReactNode } from "react";

// Everything inside the cards is made-up sample data: this page is public, so it must never show
// a real store.

/** Position in a staggered entrance; read by the animations in login.css. */
const step = (n: number) => ({ "--step": n }) as CSSProperties;

const Pill = ({ children }: { children: ReactNode }) => (
  <span className="shrink-0 rounded-full border border-green-400/30 bg-green-400/15 px-2.5 py-1 text-[11px] leading-4 font-semibold text-brand-glow">
    {children}
  </span>
);

const Card = ({
  title,
  subtitle,
  pill,
  note,
  children,
}: {
  title: string;
  subtitle: string;
  pill?: string;
  /** Small floating label on the card's top corner: [caption, value]. */
  note: [string, string];
  children: ReactNode;
}) => (
  <div className="login-glass login-rise relative p-5">
    <div className="login-float absolute -top-9 -right-3 rounded-2xl border border-white/15 bg-[#0a1a10] px-3.5 py-2 shadow-xl">
      <p className="text-[11px] leading-4 text-brand-nav">{note[0]}</p>
      <p className="text-[13px] leading-5 font-semibold text-brand-glow">
        {note[1]}
      </p>
    </div>
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="truncate text-xs text-brand-nav">{subtitle}</p>
      </div>
      {pill && <Pill>{pill}</Pill>}
    </div>
    {children}
  </div>
);

const STORES = [
  { name: "Willow & Pine", plan: "Monthly plan", status: "Trial" },
  { name: "Northfield Supply", plan: "Usage plan", status: "Active" },
  { name: "Harbor Goods", plan: "Monthly plan", status: "Active" },
  { name: "Juniper Kids", plan: "Free plan", status: "Inactive" },
];

const STATUS_DOT: Record<string, string> = {
  Trial: "bg-amber-300",
  Active: "bg-green-400",
  Inactive: "bg-white/35",
};

const StoresScene = () => (
  <Card
    title="Subscribers"
    subtitle="Newest installs first"
    note={["Just installed", "Willow & Pine"]}
  >
    <ul className="flex flex-col gap-2">
      {STORES.map((store, i) => (
        <li
          key={store.name}
          style={step(i + 1)}
          className="login-rise flex items-center gap-3 rounded-xl border border-white/8 bg-white/4 px-3 py-2"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-green-500/50 to-lime-400/30 font-display text-sm font-bold text-white">
            {store.name[0]}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] leading-5 font-medium text-white">
              {store.name}
            </span>
            <span className="block text-[11px] leading-4 text-brand-nav">
              {store.plan}
            </span>
          </span>
          <span className="flex items-center gap-1.5 text-xs text-brand-nav">
            <span
              className={`size-1.5 rounded-full ${STATUS_DOT[store.status]}`}
            />
            {store.status}
          </span>
        </li>
      ))}
    </ul>
  </Card>
);

const CHECKS = [
  ["Shopify webhooks", "Reconnected"],
  ["Claim emails", "Sending"],
  ["Protection product", "In sync"],
  ["Cart widget", "Switched on"],
];

const CheckupScene = () => (
  <Card
    title="Store check-up"
    subtitle="harbor-goods.myshopify.com"
    pill="All clear"
    note={["Fixed by", "Support, no code"]}
  >
    <ul className="divide-y divide-white/8">
      {CHECKS.map(([name, result], i) => (
        <li key={name} className="flex items-center gap-3 py-3 last:pb-0">
          <span
            style={step(i)}
            className="login-pop flex size-6 shrink-0 items-center justify-center rounded-full border border-green-400/40 bg-green-400/20"
          >
            <svg viewBox="0 0 12 12" className="size-3" fill="none">
              <path
                d="M2.5 6.5 5 9l4.5-5.5"
                stroke="#86efac"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="flex-1 text-[13px] text-white">{name}</span>
          <span className="text-xs text-brand-nav">{result}</span>
        </li>
      ))}
    </ul>
  </Card>
);

const ROUTES = [
  { d: "M60 112 Q 160 -4 272 50", end: [272, 50] },
  { d: "M60 112 Q 220 28 376 88", end: [376, 88] },
  { d: "M60 112 Q 180 156 304 126", end: [304, 126] },
];

const PARCELS = [
  ["In transit", "16", "bg-sky-300"],
  ["Out today", "5", "bg-lime-300"],
  ["Delivered", "48", "bg-green-400"],
  ["Problem", "2", "bg-amber-300"],
];

const ParcelsScene = () => (
  <Card
    title="Parcels on the move"
    subtitle="Last 30 days"
    note={["Needs a look", "2 parcels"]}
  >
    <svg
      viewBox="0 0 420 160"
      className="w-full rounded-xl border border-white/8 bg-black/20"
      fill="none"
    >
      <defs>
        <pattern
          id="login-map"
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1" fill="#fff" fillOpacity="0.1" />
        </pattern>
        <linearGradient id="login-route" x1="0" x2="1" y1="0" y2="0">
          <stop stopColor="#22c55e" />
          <stop offset="1" stopColor="#d9f99d" />
        </linearGradient>
      </defs>
      <rect width="420" height="160" fill="url(#login-map)" />
      {ROUTES.map(({ d, end: [x, y] }, i) => (
        <g key={d} style={step(i)}>
          <path
            d={d}
            pathLength="1"
            className="login-draw"
            stroke="url(#login-route)"
            strokeWidth="2"
          />
          <circle cx={x} cy={y} r="4" fill="#bef264" className="login-ping" />
          <circle cx={x} cy={y} r="4" fill="#d9f99d" />
        </g>
      ))}
      <circle cx="60" cy="112" r="9" fill="#22c55e" fillOpacity="0.25" />
      <circle cx="60" cy="112" r="4.5" fill="#4ade80" />
    </svg>
    <dl className="mt-4 grid grid-cols-4 gap-2">
      {PARCELS.map(([label, count, dot], i) => (
        <div key={label} style={step(i + 2)} className="login-rise">
          <dt className="flex items-center gap-1.5 text-[11px] leading-4 whitespace-nowrap text-brand-nav">
            <span className={`size-1.5 rounded-full ${dot}`} />
            {label}
          </dt>
          <dd className="font-display text-xl leading-7 font-bold text-white">
            {count}
          </dd>
        </div>
      ))}
    </dl>
  </Card>
);

const Key = ({ children }: { children: ReactNode }) => (
  <span className="text-lime-300">{children}</span>
);

// One node per line, so each can appear in turn.
const CODE: ReactNode[] = [
  <>
    <span className="text-sky-300">query</span> {"{"}
  </>,
  <>
    {"  "}shop {"{"} name plan {"{"} displayName {"} }"}
  </>,
  <>{"}"}</>,
  <span className="text-brand-nav-subdued"># Result</span>,
  <>
    {'{ "'}
    <Key>shop</Key>
    {'": {'}
  </>,
  <>
    {'    "'}
    <Key>name</Key>
    {'": "Northfield Supply",'}
  </>,
  <>
    {'    "'}
    <Key>plan</Key>
    {'": { "'}
    <Key>displayName</Key>
    {'": "Grow" }'}
  </>,
  <>{"} }"}</>,
];

const GraphqlScene = () => (
  <Card
    title="GraphQL runner"
    subtitle="northfield-supply.myshopify.com"
    pill="Success"
    note={["Only for", "Developers"]}
  >
    <pre className="overflow-hidden rounded-xl border border-white/8 bg-black/35 p-4 font-mono text-xs leading-6 text-white">
      {CODE.map((line, i) => (
        <span key={i} style={step(i)} className="login-rise block">
          {line}
        </span>
      ))}
    </pre>
  </Card>
);

const SLIDES = [
  {
    title: "Every store in one place",
    text: "See who installed, who is on a trial and who needs a hand.",
    Scene: StoresScene,
  },
  {
    title: "Fix it before they ask twice",
    text: "Check a store’s emails, webhooks and protection product, then repair them yourself.",
    Scene: CheckupScene,
  },
  {
    title: "Know where every parcel is",
    text: "Spot parcels that are stuck or delayed before the customer writes in.",
    Scene: ParcelsScene,
  },
  {
    title: "Go deeper when you need to",
    text: "Run a Shopify Admin query against a store, right from your browser.",
    Scene: GraphqlScene,
  },
];

/** The login page's right side: slides about what the team does here. */
export default function LoginShowcase() {
  const [active, setActive] = useState(0);
  // Picking a slide by hand stops the slider for good, so it can't move on while being read.
  const [playing, setPlaying] = useState(true);
  const { title, text, Scene } = SLIDES[active];

  return (
    <section
      aria-label="What you can do in ShipGuard Admin"
      className="login-showcase relative flex w-full max-w-[470px] flex-col items-center"
    >
      {/* Fixed height, card on the bottom edge: the text and bars stay put between slides. */}
      <div
        key={active}
        aria-hidden="true"
        className="flex h-[340px] w-full flex-col justify-end"
      >
        <Scene />
      </div>
      <div
        key={title}
        className="login-rise mt-10 h-24 max-w-[400px] text-center"
      >
        <h2 className="font-display text-[22px] leading-8 font-bold tracking-tight text-white">
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-balance text-brand-nav">
          {text}
        </p>
      </div>
      <div className="mt-3 flex">
        {SLIDES.map((slide, i) => (
          <button
            key={slide.title}
            type="button"
            aria-label={`Show: ${slide.title}`}
            aria-current={i === active}
            onClick={() => {
              setPlaying(false);
              setActive(i);
            }}
            className="rounded-full px-1 py-3 focus-visible:outline-2 focus-visible:outline-brand-glow"
          >
            <span
              className={`block h-[5px] overflow-hidden rounded-full bg-white/20 transition-[width] duration-300 ${
                i === active ? "w-10" : "w-6 hover:bg-white/40"
              }`}
            >
              {i === active && (
                <span
                  className={`login-progress block h-full ${
                    playing ? "login-progress--running" : ""
                  }`}
                  onAnimationEnd={() => setActive((i + 1) % SLIDES.length)}
                />
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
