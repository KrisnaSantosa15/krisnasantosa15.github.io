import HandDemo from "../demos/HandDemo.jsx";
import DockDemo from "../demos/DockDemo.jsx";
import SwarmDemo from "../demos/SwarmDemo.jsx";
import SnakeDemo from "../demos/SnakeDemo.jsx";

const gh = (r) => `https://github.com/KrisnaSantosa15/${r}`;
const A = ({ href, children }) => <a className="link" href={href} target="_blank" rel="noreferrer">{children}</a>;

export default function Work() {
  return (
    <section id="work" data-scene="1" className="work wrap" aria-labelledby="work-h">
      <div className="day">
        <div>
          <h2 id="work-h">By day, I build Dicoding</h2>
          <p>Since March 2026 I have been a product engineer at Dicoding, an Indonesian platform for learning to build software. I work across PHP, React and TypeScript, writing the tests first, and have merged more than 200 pull requests into the main product.</p>
        </div>
        <dl>
          <div><dt>Pijak 2027</dt><dd>Registration for the web developer programme run with IBM SkillsBuild. <A href="https://www.dicoding.com/pijak">See Pijak</A></dd></div>
          <div><dt>Forum AI Assist</dt><dd>A first answer for student questions, grounded in course material and past discussions.</dd></div>
          <div><dt>Daily Add-Ons</dt><dd>The purchase flow for buying learning access a day at a time.</dd></div>
        </dl>
      </div>

      <header className="work-head">
        <h2>After hours, I build things you can play with</h2>
        <p>These four are small versions rebuilt for the browser. Each shows the idea at the centre of a real project, and the repository holds the full thing.</p>
      </header>

      <article className="piece">
        <div className="piece-text">
          <h3>A hand is 42 numbers</h3>
          <p>Real-time BISINDO reads the Indonesian sign language alphabet. The classifier never sees a photo. It gets 21 points found on the hand, and it learned all 26 letters from 312 pictures.</p>
          <p>Bend the fingers and watch the numbers move, or put your own hand in.</p>
          <p className="piece-links"><A href={gh("realtime-bisindo-classification")}>BISINDO on GitHub</A><A href="https://realtime-bisindo-classification.streamlit.app/">Try the classifier</A></p>
        </div>
        <HandDemo />
      </article>

      <article className="piece piece-wide">
        <DockDemo />
        <div className="piece-text">
          <h3>Desktop software that weighs a megabyte</h3>
          <p>Wharf is a dock for Windows. Notch is a Dynamic Island for the same screen, and the menu at the top of this page behaves like it. Both are plain Rust drawing straight to Win32, with no browser hidden inside.</p>
          <dl className="facts"><div><dt>Wharf</dt><dd>~880 KB</dd></div><div><dt>Notch</dt><dd>~1.4 MB</dd></div><div><dt>Idle CPU, both</dt><dd>0%</dd></div></dl>
          <p className="piece-links"><A href={gh("wharf")}>Wharf on GitHub</A><A href={gh("notch")}>Notch on GitHub</A></p>
        </div>
      </article>

      <article className="piece piece-flip">
        <div className="piece-text">
          <h3>Let the swarm tune it</h3>
          <p>HyperMeta, built at Braincore.id, searches for good model settings the way birds look for food. Each particle remembers its own best spot and drifts toward the best anyone has found.</p>
          <p>Here, bigger dots mean a better score. The swarm cannot see them. It only learns the score where it lands, and it can settle on the wrong hill.</p>
          <p className="piece-links"><A href={gh("braincore-hyperparameter-tuning")}>HyperMeta on GitHub</A></p>
        </div>
        <SwarmDemo />
      </article>

      <article className="piece piece-wide">
        <SnakeDemo />
        <div className="piece-text">
          <h3>Snake, with its thoughts showing</h3>
          <p>In the original, a decision model called Laya picks each turn in about 35 ms on a GPU. In your browser a short path search stands in for it, with the same readout: how much it trusts every direction before it commits.</p>
          <p className="piece-links"><A href={gh("snake-laya-ai")}>Snake Laya AI</A><A href={gh("sudoku-laya-ai")}>Sudoku Laya AI</A></p>
        </div>
      </article>

      <div className="stories">
        <article>
          <h3>SILAR</h3>
          <p>Children hold a card in front of a phone and a sign appears on it in 3D. I led the team that built this augmented reality app for deaf learners, and it took second place in Indonesia's national student digital innovation competition in 2024.</p>
          <p className="piece-links"><A href="https://www.linkedin.com/posts/krisna-santosa_lidm2024-digitalinnovation-ar-activity-7237514674529779713-i7rm">Read the story</A><A href={gh("silar")}>SILAR on GitHub</A></p>
        </article>
        <article>
          <h3>CEKREK BEDAS</h3>
          <p>Autism screening for special education schools in Bandung Regency. It brings the M-CHAT-R/F questionnaire online, follows each child over time and suggests daily activities. Second place in the regency innovation competition, 2024.</p>
          <p className="piece-links"><A href={gh("cekrek")}>CEKREK on GitHub</A></p>
        </article>
        <article>
          <h3>Search by Memory</h3>
          <p>You used a small cousin of it at the top of this page. The desktop version indexes your own files on your own machine, so you can look for "that tutorial about attention" and find the PDF you never renamed. Nothing leaves the computer.</p>
          <p className="piece-links"><A href={gh("search-by-memory")}>Search by Memory on GitHub</A></p>
        </article>
      </div>
    </section>
  );
}
