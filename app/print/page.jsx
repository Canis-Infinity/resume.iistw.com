import { getResume } from '@/lib/resume.mjs';
import { getWorks } from '@/lib/works.mjs';
import QRCode from 'qrcode';
import './print.css';
export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, title: 'Canis Chang | Resume' };

function Intro({ profile }) {
  return (
    <>
      {profile.intro.map((part, i) =>
        part.list ? (
          <ul key={i}>
            {part.list.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{part.text}</p>
        ),
      )}
    </>
  );
}
function Work({ work, lang }) {
  return (
    <article className="pdf-work">
      {work.cover ? <img className="pdf-cover" src={work.cover} alt="" /> : <div />}
      <div>
        <h3>{work.title[lang]}</h3>
        <p>{work.content[lang]}</p>
        <p className="pdf-tags">{work.tags.join(' · ')}</p>
        {work.links.map((link) => (
          <a key={link.label} href={link.url}>
            {link.url}
          </a>
        ))}
      </div>
      {work.qr && (
        <a href={work.links[0].url}>
          <img className="pdf-qr" src={work.qr} alt="QR Code" />
        </a>
      )}
    </article>
  );
}
export default async function PrintPage({ searchParams }) {
  const params = await searchParams;
  const data = await getResume();
  const lang = params.lang === 'en' ? 'en' : 'tw',
    p = data[lang];
  const works = await getWorks();
  for (const work of works)
    work.qr = work.links[0]
      ? await QRCode.toDataURL(work.links[0].url, {
          width: 180,
          margin: 2,
          errorCorrectionLevel: 'M',
        })
      : '';
  const projectPageCount = Math.ceil(works.length / 6);
  const projectPages = [];
  let offset = 0;
  for (let i = 0; i < projectPageCount; i++) {
    const count =
      Math.floor(works.length / projectPageCount) + (i < works.length % projectPageCount ? 1 : 0);
    projectPages.push(works.slice(offset, offset + count));
    offset += count;
  }
  return (
    <main className="pdf-document" lang={lang === 'en' ? 'en' : 'zh-Hant'}>
      <section className="pdf-opening">
        <header className="pdf-hero">
          <div className="pdf-hero-heading">
            <div>
              <h1>
                {p.name} <span>{p.secondaryName}</span>
              </h1>
              <h2>{p.role}</h2>
              <p>
                {p.education} · {p.location}
              </p>
            </div>
            <div className="pdf-contact">
              {Object.entries(p.links)
                .filter(([, url]) => url)
                .map(([key, url]) => (
                  <a key={key} href={url}>
                    {url.replace(/^https?:\/\//, '')}
                  </a>
                ))}
            </div>
          </div>
          <div className="pdf-intro">
            <Intro profile={p} />
          </div>
        </header>
      </section>
      <section className="pdf-experience">
        <h2 className="pdf-section-title">{lang === 'tw' ? '工作經歷' : 'Experience'}</h2>
        <ol className="pdf-timeline">
          {p.jobs.map((job, i) => (
            <li key={i}>
              <div className="pdf-job-heading">
                <div>
                  <h3>{job.title}</h3>
                  <p>{job.company}</p>
                </div>
                <time>{job.date}</time>
              </div>
              {job.intro && <p>{job.intro}</p>}
              <ul>
                {job.items.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <h2 className="pdf-section-title pdf-skills-heading">
          {lang === 'tw' ? '專業技能' : 'Skills'}
        </h2>
        <div className="pdf-skill-summary">
          {p.skills.map((skill, i) => (
            <div key={i}>
              <h3>{skill.title}</h3>
              {skill.groups.map((group, j) => (
                <div className="pdf-skill-group" key={j}>
                  <h4>{group.title}</h4>
                  {j === 0 ? (
                    <dl>
                      {group.items.map((item, k) => (
                        <div className="pdf-skill-detail" key={k}>
                          <dt>{item.name}</dt>
                          <dd>{item.description}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p>
                      {group.items.map((item) => (
                        <span className="pdf-skill-tag" key={item.name}>
                          {item.name}
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
      {projectPages.map((pageWorks, pageIndex) => (
        <section className="pdf-project-page" key={pageIndex}>
          <h2 className="pdf-section-title">
            {lang === 'tw' ? '作品集' : 'Projects'}{' '}
            <span className="pdf-section-count">
              {pageIndex + 1} / {projectPageCount}
            </span>
          </h2>
          {pageWorks.map((work) => (
            <Work key={work.id} work={work} lang={lang} />
          ))}
        </section>
      ))}
      <span id="pdf-ready" hidden />
    </main>
  );
}
