import { useState } from 'react';
import { Star, BadgeCheck, ArrowUpRight, Quote } from 'lucide-react';

const REVIEWS = [
  {
    name: 'Eleanor Vance',
    title: 'Creative Director, Pentagram',
    quote: 'The 120gsm cotton stock takes fountain ink without a whisper of feathering. Nothing else on my desk survives.',
    rating: 5,
    date: '02.11.25',
    product: 'No. 4 Ledger Notebook',
    verified: true,
  },
  {
    name: 'Marcus Oduya',
    title: 'Partner, Heller & Frame LLP',
    quote: 'We seal every closing letter on their correspondence stock. Clients notice. That is the entire point.',
    rating: 5,
    date: '28.10.25',
    product: 'Diplomat Letter Set',
    verified: true,
  },
  {
    name: 'Ingrid Sørensen',
    title: 'Architect, Snøhetta',
    quote: 'Precise grid, true 5mm. The first dot pad I have used that respects measurement as a discipline.',
    rating: 5,
    date: '19.10.25',
    product: 'Survey Dot Pad A5',
    verified: true,
  },
  {
    name: 'Thomas Reize',
    title: 'Editor-in-Chief, Monocle',
    quote: 'Heavy, exact, unapologetically formal. Stationery for people who still write decisions down.',
    rating: 4,
    date: '11.10.25',
    product: 'Chairman Desk Folio',
    verified: false,
  },
  {
    name: 'Adaeze Nwosu',
    title: 'Founder, Nwosu Estates',
    quote: 'Ordered five hundred embossed cards for the board. Reorder placed before the box was empty.',
    rating: 5,
    date: '03.10.25',
    product: 'Engraved Calling Cards',
    verified: true,
  },
  {
    name: 'Julian Marsh',
    title: 'Head of Brand, Aesop',
    quote: 'The tactile weight communicates authority before a single word is read.',
    rating: 5,
    date: '27.09.25',
    product: 'No. 4 Ledger Notebook',
    verified: true,
  },
];

const PRESS = [
  { outlet: 'Financial Times', line: '"The last word in executive paper goods."', section: 'How To Spend It', year: '2025' },
  { outlet: 'Monocle', line: '"Stationery that legislates rather than suggests."', section: 'Issue 188', year: '2025' },
  { outlet: 'Kinfolk', line: '"Weight, in every sense, done correctly."', section: 'The Object Issue', year: '2024' },
  { outlet: 'Wallpaper*', line: '"A standard the industry now measures itself against."', section: 'Design Awards', year: '2024' },
];

const CLIENTS = [
  { name: 'Goldman Sachs', dept: 'Executive Office', since: '2018' },
  { name: 'Soho House', dept: 'Member Correspondence', since: '2019' },
  { name: 'Christie\u2019s', dept: 'Auction Documentation', since: '2016' },
  { name: 'The Connaught', dept: 'Guest Stationery', since: '2021' },
  { name: 'Hermès UK', dept: 'Atelier Notation', since: '2022' },
  { name: 'RIBA', dept: 'Presidential Papers', since: '2017' },
];

const BREAKDOWN = [
  { label: '5', pct: 91 },
  { label: '4', pct: 7 },
  { label: '3', pct: 1 },
  { label: '2', pct: 1 },
  { label: '1', pct: 0 },
];

function Stars({ n }) {
  return (
    <span className="inline-flex gap-[1px]">
      {[0, 1, 2, 3, 4].map((i) => (
        <Star
          key={i}
          size={9}
          strokeWidth={1.5}
          className={i < n ? 'fill-[#1A1612] text-[#1A1612]' : 'text-[#B9B0A0]'}
        />
      ))}
    </span>
  );
}

export default function App() {
  const [tab, setTab] = useState('reviews');

  return (
    <div className="min-h-screen bg-[#D8D2C4] flex justify-center py-6 px-3 font-['Archivo']">
      <link
        href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT@9..144,300..900,0&family=Archivo:wght@400;500;600;700&family=Spectral:ital,wght@0,400;0,500;1,400&display=swap"
        rel="stylesheet"
      />
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .serif { font-family: 'Fraunces', serif; }
        .quote-serif { font-family: 'Spectral', serif; }
        .hairline { box-shadow: 0 0 0 0.5px #1A1612; }
        .app-frame::-webkit-scrollbar { width: 0; }
        .grain {
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
        }
      `,
        }}
      />

      {/* Phone frame */}
      <div className="w-full max-w-[400px] bg-[#F2EDE2] grain border border-[#1A1612] shadow-[8px_8px_0_#1A1612] overflow-hidden">
        {/* ── Masthead ── */}
        <header className="border-b-2 border-[#1A1612]">
          <div className="flex items-stretch divide-x divide-[#1A1612] border-b border-[#1A1612] text-[8px] uppercase tracking-[0.18em] text-[#1A1612]">
            <span className="px-2 py-1">Profile</span>
            <span className="px-2 py-1">Vol. XII</span>
            <span className="px-2 py-1 flex-1 text-right">Est. 1894 · London EC1</span>
          </div>
          <div className="px-3 pt-3 pb-2 flex items-end justify-between">
            <div>
              <h1 className="serif text-[34px] leading-[0.92] font-semibold text-[#1A1612] tracking-[-0.01em]">
                Aldgate
                <br />
                Paper Co.
              </h1>
              <p className="mt-1.5 text-[9px] uppercase tracking-[0.22em] text-[#5C5346]">
                Fine Stationers to Industry &amp; State
              </p>
            </div>
            <div className="text-right border border-[#1A1612] px-2 py-1.5 bg-[#1A1612] text-[#F2EDE2]">
              <div className="serif text-[26px] leading-none font-medium">4.94</div>
              <div className="mt-0.5 text-[7px] uppercase tracking-[0.18em]">Composite Rating</div>
            </div>
          </div>

          {/* Stat strip */}
          <div className="grid grid-cols-4 divide-x divide-[#1A1612] border-t border-[#1A1612] text-center">
            {[
              ['12,408', 'Reviews'],
              ['98%', 'Reorder'],
              ['131', 'Yrs Trading'],
              ['2', 'Royal Warrants'],
            ].map(([v, l]) => (
              <div key={l} className="py-2">
                <div className="serif text-[15px] font-semibold text-[#1A1612] leading-none">{v}</div>
                <div className="mt-1 text-[7px] uppercase tracking-[0.16em] text-[#5C5346]">{l}</div>
              </div>
            ))}
          </div>
        </header>

        {/* ── Tabs ── */}
        <nav className="grid grid-cols-3 border-b-2 border-[#1A1612] divide-x divide-[#1A1612]">
          {[
            ['reviews', 'Testimony', '12.4k'],
            ['press', 'In Print', '34'],
            ['clients', 'Accounts', '210'],
          ].map(([key, label, count]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`py-2.5 text-[10px] uppercase tracking-[0.16em] flex items-center justify-center gap-1.5 ${
                tab === key
                  ? 'bg-[#1A1612] text-[#F2EDE2] font-semibold'
                  : 'bg-transparent text-[#1A1612] hover:bg-[#E6DFCF]'
              }`}
            >
              {label}
              <sup className="text-[7px] tracking-normal">{count}</sup>
            </button>
          ))}
        </nav>

        {/* ── Body ── */}
        <main className="app-frame max-h-[560px] overflow-y-auto">
          {tab === 'reviews' && (
            <div>
              {/* Rating breakdown */}
              <section className="grid grid-cols-[1fr_1.4fr] divide-x divide-[#1A1612] border-b border-[#1A1612]">
                <div className="p-3">
                  <p className="text-[8px] uppercase tracking-[0.2em] text-[#5C5346]">The Verdict</p>
                  <p className="quote-serif italic text-[13px] leading-[1.3] text-[#1A1612] mt-1.5">
                    Ranked first among fine stationers, four consecutive years.
                  </p>
                  <p className="mt-2 text-[8px] uppercase tracking-[0.14em] text-[#7A2E1F] font-semibold">
                    — Stationers' Guild Audit, 2025
                  </p>
                </div>
                <div className="p-3">
                  {BREAKDOWN.map((b) => (
                    <div key={b.label} className="flex items-center gap-2 mb-[5px] last:mb-0">
                      <span className="text-[9px] w-2 text-[#1A1612] font-semibold">{b.label}</span>
                      <div className="flex-1 h-[7px] border border-[#1A1612]">
                        <div className="h-full bg-[#1A1612]" style={{ width: `${b.pct}%` }} />
                      </div>
                      <span className="text-[8px] w-7 text-right text-[#5C5346]">{b.pct}%</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Featured pull quote */}
              <section className="border-b border-[#1A1612] bg-[#7A2E1F] text-[#F2EDE2] p-4 relative">
                <Quote size={18} className="absolute top-3 right-3 opacity-40" strokeWidth={1.5} />
                <p className="text-[8px] uppercase tracking-[0.22em] opacity-70">Testimonial of Record</p>
                <p className="serif text-[19px] leading-[1.18] mt-2 font-medium">
                  "Contracts signed on Aldgate stock simply feel more binding. We have used nothing else since 1962."
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[#F2EDE2]/30 pt-2">
                  <span className="text-[9px] uppercase tracking-[0.16em] font-semibold">
                    Office of the Lord Mayor of London
                  </span>
                  <Stars n={5} />
                </div>
              </section>

              {/* Review grid */}
              <section className="grid grid-cols-2">
                {REVIEWS.map((r, i) => (
                  <article
                    key={r.name}
                    className={`p-3 border-[#1A1612] border-b ${i % 2 === 0 ? 'border-r' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <Stars n={r.rating} />
                      <span className="text-[7px] tracking-[0.1em] text-[#5C5346]">{r.date}</span>
                    </div>
                    <p className="quote-serif text-[11px] leading-[1.4] text-[#1A1612] mt-2">
                      "{r.quote}"
                    </p>
                    <div className="mt-2.5 pt-2 border-t border-[#1A1612]/25">
                      <p className="text-[9px] font-bold text-[#1A1612] uppercase tracking-[0.06em] flex items-center gap-1">
                        {r.name}
                        {r.verified && <BadgeCheck size={9} className="text-[#7A2E1F]" strokeWidth={2} />}
                      </p>
                      <p className="text-[8px] text-[#5C5346] leading-tight mt-0.5">{r.title}</p>
                      <p className="text-[7px] uppercase tracking-[0.12em] text-[#7A2E1F] mt-1 font-semibold">
                        {r.product}
                      </p>
                    </div>
                  </article>
                ))}
              </section>
            </div>
          )}

          {tab === 'press' && (
            <div>
              {PRESS.map((p, i) => (
                <article key={p.outlet} className="border-b border-[#1A1612] p-3.5 grid grid-cols-[24px_1fr_auto] gap-3">
                  <div className="serif text-[20px] font-semibold text-[#7A2E1F] leading-none">
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  <div>
                    <h3 className="serif text-[16px] font-semibold text-[#1A1612] leading-tight">{p.outlet}</h3>
                    <p className="quote-serif italic text-[12px] text-[#3A332A] mt-1 leading-[1.35]">{p.line}</p>
                    <p className="text-[8px] uppercase tracking-[0.16em] text-[#5C5346] mt-1.5">
                      {p.section} · {p.year}
                    </p>
                  </div>
                  <ArrowUpRight size={13} className="text-[#1A1612] mt-1" strokeWidth={1.5} />
                </article>
              ))}
              <div className="p-3 grid grid-cols-3 divide-x divide-[#1A1612] text-center">
                {[
                  ['34', 'Features'],
                  ['9', 'Cover Stories'],
                  ['6', 'Design Awards'],
                ].map(([v, l]) => (
                  <div key={l}>
                    <div className="serif text-[18px] font-semibold text-[#1A1612]">{v}</div>
                    <div className="text-[7px] uppercase tracking-[0.16em] text-[#5C5346] mt-0.5">{l}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'clients' && (
            <div>
              <div className="px-3 py-2 border-b border-[#1A1612] flex justify-between text-[7px] uppercase tracking-[0.2em] text-[#5C5346]">
                <span>Account</span>
                <span>Standing Order Since</span>
              </div>
              {CLIENTS.map((c) => (
                <div key={c.name} className="px-3 py-2.5 border-b border-[#1A1612]/30 flex items-center justify-between">
                  <div>
                    <p className="serif text-[14px] font-semibold text-[#1A1612] leading-none">{c.name}</p>
                    <p className="text-[8px] uppercase tracking-[0.12em] text-[#5C5346] mt-1">{c.dept}</p>
                  </div>
                  <span className="serif text-[13px] text-[#7A2E1F] font-medium">{c.since}</span>
                </div>
              ))}
              <p className="px-3 py-3 quote-serif italic text-[11px] text-[#5C5346] leading-snug">
                Institutional accounts are accepted by application and held in perpetuity.
              </p>
            </div>
          )}
        </main>

        {/* ── Footer CTA ── */}
        <footer className="border-t-2 border-[#1A1612] grid grid-cols-[1fr_auto] divide-x divide-[#F2EDE2]/30 bg-[#1A1612] text-[#F2EDE2]">
          <button className="py-3 px-3 text-left hover:bg-[#2A241D]">
            <span className="block text-[7px] uppercase tracking-[0.22em] opacity-60">Join 12,408 signatories</span>
            <span className="serif text-[14px] font-medium">Request the Ledger Catalogue</span>
          </button>
          <button className="px-4 flex items-center justify-center hover:bg-[#7A2E1F]">
            <ArrowUpRight size={16} strokeWidth={1.5} />
          </button>
        </footer>
      </div>
    </div>
  );
}