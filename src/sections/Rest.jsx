import { useState } from "react";
import { awards, certs, kinds, papers, projects } from "../data/items.js";
import { path, profile, toolbox } from "../data/profile.js";

export function About() {
  return (
    <section id="about" data-scene="2" className="about wrap" aria-labelledby="about-h">
      <div className="about-text">
        <h2 id="about-h">Full-stack first, then the models got interesting</h2>
        <p>I have been building for the web since vocational school, more than five years now. Machine learning arrived at university, turned into published research, and stayed. Most of what I make sits where the two meet: a model is only useful once somebody can hold it.</p>
        <p>That has meant sign language for deaf children, autism screening for special schools, and lately tools for my own desktop. I am a bit of a perfectionist about how things feel, which is why the menu at the top of this page bounces.</p>
        <dl className="toolbox">{toolbox.map((t) => <div key={t.name}><dt>{t.name}</dt><dd>{t.list}</dd></div>)}</dl>
        <p><a className="link" href={profile.cv} target="_blank" rel="noreferrer">Read my CV (PDF)</a></p>
      </div>
    </section>
  );
}

export function Path() {
  return (
    <section id="path" data-scene="3" className="path wrap" aria-labelledby="path-h">
      <header><h2 id="path-h">It starts in Garut</h2><p>A town in West Java with volcanoes on every side. The ground behind this text is its real elevation, one dot at a time.</p></header>
      <ol>{path.map((p) => <li key={p.title}><p className="when">{p.when}</p><h3>{p.title}</h3><p className="role">{p.role}</p><p>{p.text}</p></li>)}</ol>
    </section>
  );
}

const FILTERS = ["native", "vision", "language", "data", "web"];
export function Record() {
  const [kind, setKind] = useState(null);
  const list = projects.filter((p) => !kind || p.kind === kind).sort((a, b) => b.year - a.year);
  return (
    <section id="record" data-scene="4" className="record" aria-labelledby="record-h">
      <div className="wrap">
        <h2 id="record-h">Eight awards since 2021</h2>
        <ol className="awards">{awards.map((a) => (
          <li key={a.id}><a href={a.href} target="_blank" rel="noreferrer"><span className="award-title">{a.title}</span><span>{a.line}<small>{a.by}</small></span><span className="award-year">{a.year}</span></a></li>
        ))}</ol>
        <details className="certs"><summary>{certs.length} certificates</summary>
          <ul>{certs.map((c) => <li key={c.id}>{c.href ? <a href={c.href} target="_blank" rel="noreferrer">{c.title}</a> : <strong>{c.title}</strong>}<span>{c.by}, {c.year}</span></li>)}</ul>
        </details>

        <h2>Papers</h2>
        <ol className="awards">{papers.map((p) => (
          <li key={p.id}><a href={p.href} target="_blank" rel="noreferrer"><span className="award-title">{p.title}</span><span>{p.line}<small>{p.by}</small></span><span className="award-year">{p.year}</span></a></li>
        ))}</ol>

        <h2 id="archive">Every project, in a list</h2>
        <div className="chips" role="group" aria-label="Filter projects">
          <button type="button" className="chip" aria-pressed={!kind} onClick={() => setKind(null)}>All {projects.length}</button>
          {FILTERS.map((k) => <button type="button" className="chip" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{kinds[k].label}</button>)}
        </div>
        <ul className="archive">{list.map((p) => {
          const url = p.live ?? p.href, body = <><span className="archive-title">{p.title}</span><span>{p.line}</span><span className="archive-metric">{p.metric}</span><span className="archive-year">{p.year}</span></>;
          return <li key={p.id}>{url ? <a href={url} target="_blank" rel="noreferrer">{body}</a> : <div>{body}</div>}</li>;
        })}</ul>
      </div>
    </section>
  );
}

export function Contact() {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(profile.email); setCopied(true); setTimeout(() => setCopied(false), 2400); } catch { window.location.href = `mailto:${profile.email}`; } };
  return (
    <section id="contact" data-scene="5" className="contact wrap" aria-labelledby="contact-h">
      <h2 id="contact-h" className="sr-only">Contact</h2>
      <div className="contact-in">
        <p className="lead">Hatur nuhun is Sundanese for thank you. If something here made you think of a problem worth solving, write to me.</p>
        <p className="contact-mail"><a href={`mailto:${profile.email}`}>{profile.email}</a></p>
        <div className="chips">
          <button type="button" className="chip" onClick={copy}><span role="status">{copied ? "Email copied" : "Copy email"}</span></button>
          {[["CV (PDF)", profile.cv], ["LinkedIn", profile.linkedin], ["GitHub", profile.github], ["Instagram", profile.instagram], ["WhatsApp", profile.whatsapp]].map(([n, h]) => <a className="chip" key={n} href={h} target="_blank" rel="noreferrer">{n}</a>)}
        </div>
      </div>
      <footer>Elevation data from Terrain Tiles on AWS. Word vectors from multilingual MiniLM.</footer>
    </section>
  );
}
