'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Code2,
  Download,
  Globe,
  GraduationCap,
  Languages,
  MapPin,
  Moon,
  Sun,
  FolderOpen,
  RefreshCw,
  Server,
  Database,
  Wrench,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Item, ItemContent, ItemTitle, ItemDescription, ItemGroup } from '@/components/ui/item';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyMedia,
} from '@/components/ui/empty';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';
import {
  Timeline,
  TimelineItem,
  TimelineDot,
  TimelineConnector,
  TimelineContent,
  TimelineHeader,
  TimelineTitle,
  TimelineTime,
  TimelineDescription,
} from '@/components/ui/timeline';
import { QRCode, QRCodeSvg } from '@/components/ui/qr-code';
import { toast } from '@/components/ui/toast';
const labels = {
  tw: {
    about: '關於我',
    experience: '工作經歷',
    skills: '專業技能',
    works: '作品集',
    download: '下載履歷',
    studio: '工作室',
    blog: '部落格',
    empty: '目前沒有公開作品',
    error: '作品暫時無法載入',
    retry: '重新載入',
    pdfError: 'PDF 暫時無法產生，請稍後再試。',
    previous: '上一頁',
    next: '下一頁',
  },
  en: {
    about: 'About',
    experience: 'Experience',
    skills: 'Skills',
    works: 'Projects',
    download: 'Download CV',
    studio: 'Studio',
    blog: 'Blog',
    empty: 'No projects to display',
    error: 'Projects are temporarily unavailable',
    retry: 'Retry',
    pdfError: 'The PDF could not be generated. Please try again.',
    previous: 'Previous',
    next: 'Next',
  },
};
function Tip({ label, children }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
function SectionTitle({ title, subtitle, children }) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        <p className="section-kicker mb-2">{subtitle}</p>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      </div>
      {children}
    </div>
  );
}
export default function Resume({ data, works, worksError }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') router.refresh();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(refresh, 30000);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      window.clearInterval(timer);
    };
  }, [router]);
  const [lang, setLang] = useState('tw'),
    [theme, setTheme] = useState('light'),
    [downloading, setDownloading] = useState(false),
    [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(10);
  useEffect(() => {
    try {
      setLang(localStorage.getItem('iistw-resume-lang') === 'en' ? 'en' : 'tw');
      setTheme(document.documentElement.dataset.theme || 'light');
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === 'tw' ? 'zh-Hant' : 'en';
  }, [lang]);
  const t = labels[lang],
    p = data[lang],
    pageCount = Math.max(1, Math.ceil(works.length / pageSize));
  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);
  function toggleLang() {
    const next = lang === 'tw' ? 'en' : 'tw';
    setLang(next);
    try {
      localStorage.setItem('iistw-resume-lang', next);
    } catch {}
  }
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('iistw-resume-theme', next);
    } catch {}
  }
  async function download() {
    if (downloading) return;
    setDownloading(true);
    try {
      const r = await fetch(`/api/pdf?lang=${lang}`);
      if (!r.ok || !r.headers.get('content-type')?.includes('application/pdf')) throw new Error();
      const url = URL.createObjectURL(await r.blob()),
        a = document.createElement('a');
      a.href = url;
      a.download = `${p.name}-${lang === 'tw' ? '履歷' : 'CV'}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast.add({ title: lang === 'tw' ? '履歷已下載' : 'Resume downloaded', type: 'success' });
    } catch {
      toast.add({ title: t.pdfError, type: 'error' });
    } finally {
      setDownloading(false);
    }
  }
  function changePage(next, e) {
    e.preventDefault();
    setPage(Math.max(1, Math.min(pageCount, next)));
    document.getElementById('works')?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-background focus:p-3"
      >
        {lang === 'tw' ? '跳至主要內容' : 'Skip to content'}
      </a>
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <a href="#" className="inline-flex items-center gap-3 font-semibold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm">
              C.
            </span>
            Canis
            <span className="hidden font-normal text-muted-foreground sm:inline">
              / {lang === 'tw' ? '履歷' : 'Resume'}
            </span>
          </a>
          <nav className="hidden gap-6 text-sm text-muted-foreground md:flex">
            {['experience', 'skills', 'works'].map((id) => (
              <a key={id} href={`#${id}`} className="transition-colors hover:text-primary">
                {t[id]}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <Tip label={lang === 'tw' ? 'Switch to English' : '切換中文'}>
              <Button variant="ghost" size="sm" onClick={toggleLang}>
                <Languages />
                {lang === 'tw' ? 'EN' : '中文'}
              </Button>
            </Tip>
            <Tip label={theme === 'dark' ? '切換淺色 / Light mode' : '切換深色 / Dark mode'}>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? '切換淺色 / Light mode' : '切換深色 / Dark mode'}
              >
                {theme === 'dark' ? <Sun /> : <Moon />}
              </Button>
            </Tip>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-5 sm:px-8">
        <section className="grid gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:gap-16 md:py-16">
          <div>
            <Badge variant="secondary" className="mb-5 gap-2 px-3 py-1.5 text-primary">
              <Code2 className="size-3.5" />
              {p.role}
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{p.name}</h1>
            <p className="mt-2 text-xl text-muted-foreground">{p.secondaryName}</p>
            <p className="mt-6 max-w-md text-lg leading-relaxed">{p.summary}</p>
            <div className="mt-6 flex flex-col gap-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <MapPin className="size-4" />
                {p.location}
              </span>
              <span className="inline-flex items-center gap-2">
                <GraduationCap className="size-4" />
                {p.education}
              </span>
            </div>
            <div className="mt-7 flex flex-wrap gap-2">
              <Button size="lg" onClick={download} disabled={downloading}>
                {downloading ? <Spinner /> : <Download />}
                {downloading ? (lang === 'tw' ? '正在產生 PDF' : 'Generating PDF') : t.download}
              </Button>
              {p.links.github && (
                <Button
                  nativeButton={false}
                  render={<a href={p.links.github} target="_blank" rel="noreferrer" />}
                  variant="outline"
                  size="lg"
                >
                  <Code2 />
                  GitHub
                </Button>
              )}
            </div>
            <div className="mt-4 flex gap-4">
              {[
                ['studio', t.studio],
                ['blog', t.blog],
              ]
                .filter(([key]) => p.links[key])
                .map(([key, label]) => (
                  <Button
                    key={key}
                    nativeButton={false}
                    render={<a href={p.links[key]} target="_blank" rel="noreferrer" />}
                    variant="link"
                    className="px-0 text-muted-foreground"
                  >
                    <Globe />
                    {label}
                    <ArrowUpRight />
                  </Button>
                ))}
            </div>
          </div>
          <div
            id="about"
            className="resume-section flex flex-col justify-between rounded-2xl border bg-muted/25 p-6 sm:p-7"
          >
            <div>
              <p className="section-kicker mb-4">{t.about}</p>
              <div className="prose-copy text-sm leading-7 text-muted-foreground">
                {p.intro.map((part, i) =>
                  part.list ? (
                    <ul key={i}>
                      {part.list.map((line, j) => (
                        <li key={j}>{line}</li>
                      ))}
                    </ul>
                  ) : (
                    <p key={i}>{part.text}</p>
                  ),
                )}
              </div>
            </div>
            <div className="mt-6 flex items-center justify-between gap-4 border-t pt-5">
              <div>
                <p className="text-sm font-medium">resume.iistw.com</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {lang === 'tw' ? '掃描瀏覽線上履歷' : 'Scan to view this resume'}
                </p>
              </div>
              <QRCode
                value="https://resume.iistw.com"
                size={64}
                margin={2}
                className="rounded bg-white p-1"
              >
                <QRCodeSvg aria-label="履歷 QR Code" />
              </QRCode>
            </div>
          </div>
        </section>
        <Separator />
        <section id="experience" className="resume-section py-12">
          <SectionTitle title={t.experience} subtitle="Experience" />
          <Timeline className="gap-0">
            {p.jobs.map((job, i) => (
              <TimelineItem key={i} className="gap-4 pb-6 sm:gap-6">
                <TimelineDot className="mt-7 border-primary" />
                <TimelineConnector className="top-7" />
                <TimelineContent className="min-w-0 rounded-2xl border bg-card/30 p-5 sm:p-6">
                  <TimelineHeader className="mb-5 gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <TimelineTitle className="text-lg font-semibold sm:text-xl">
                        {job.title}
                      </TimelineTitle>
                      <p className="mt-1.5 text-sm font-medium text-primary">{job.company}</p>
                    </div>
                    <TimelineTime className="w-fit shrink-0 rounded-md bg-muted px-2.5 py-1 text-xs tabular-nums">
                      {job.date}
                    </TimelineTime>
                  </TimelineHeader>
                  <TimelineDescription render={<div />} className="prose-copy text-sm leading-7">
                    {job.intro && <p>{job.intro}</p>}
                    <ul>
                      {job.items.map((line, j) => (
                        <li key={j}>{line}</li>
                      ))}
                    </ul>
                  </TimelineDescription>
                </TimelineContent>
              </TimelineItem>
            ))}
          </Timeline>
        </section>
        <Separator />
        <section id="skills" className="resume-section py-12">
          <SectionTitle title={t.skills} subtitle="Skills & tools" />
          <ItemGroup className="grid items-stretch gap-6 lg:grid-cols-2">
            {p.skills.map((skill, i) => {
              const Icon = /front|前端/i.test(skill.title)
                ? Code2
                : /back|後端/i.test(skill.title)
                  ? Server
                  : /database|資料庫/i.test(skill.title)
                    ? Database
                    : /tool|工具/i.test(skill.title)
                      ? Wrench
                      : Layers;
              return (
                <Item key={i} variant="outline" className="block overflow-hidden rounded-2xl p-0">
                  <div className="flex items-center gap-4 border-b border-primary/15 bg-primary/5 px-6 py-5">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-background text-primary">
                      <Icon className="size-5" />
                    </div>
                    <ItemTitle className="text-xl font-semibold tracking-tight">
                      {skill.title}
                    </ItemTitle>
                  </div>
                  <ItemContent className="gap-0 px-6 py-2">
                    {skill.groups.map((group, j) => (
                      <div key={j} className="border-b py-5 last:border-0">
                        <h3 className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-wide text-primary">
                          <span className="size-1.5 rounded-full bg-primary/60" />
                          {group.title}
                        </h3>
                        {j === 0 ? (
                          <dl className="space-y-4">
                            {group.items.map((item, k) => (
                              <div key={k} className="grid gap-1 sm:grid-cols-[105px_1fr] sm:gap-4">
                                <dt className="text-sm font-semibold">{item.name}</dt>
                                <dd className="text-sm leading-6 text-muted-foreground">
                                  {item.description}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {group.items.map((item, k) => (
                              <Tooltip key={k}>
                                <TooltipTrigger
                                  render={
                                    <Badge
                                      variant="secondary"
                                      tabIndex={0}
                                      className="cursor-help rounded-md px-2.5 py-1.5 font-normal"
                                    />
                                  }
                                >
                                  {item.name}
                                </TooltipTrigger>
                                <TooltipContent className="max-w-72 leading-6">
                                  {item.description}
                                </TooltipContent>
                              </Tooltip>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </ItemContent>
                </Item>
              );
            })}
          </ItemGroup>
        </section>
        <Separator />
        <section id="works" className="resume-section py-12">
          <SectionTitle title={t.works} subtitle="Projects">
            <Badge variant="outline">
              {works.length} {lang === 'tw' ? '件作品' : 'projects'}
            </Badge>
          </SectionTitle>
          {worksError || !works.length ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FolderOpen />
                </EmptyMedia>
                <EmptyTitle>{worksError ? t.error : t.empty}</EmptyTitle>
                <EmptyDescription>
                  {lang === 'tw' ? '請稍後再回來看看。' : 'Please check back later.'}
                </EmptyDescription>
              </EmptyHeader>
              {worksError && (
                <Button variant="outline" onClick={() => location.reload()}>
                  <RefreshCw />
                  {t.retry}
                </Button>
              )}
            </Empty>
          ) : (
            <>
              <ItemGroup className="grid gap-5 md:grid-cols-2">
                {works.slice((page - 1) * pageSize, page * pageSize).map((work) => (
                  <Item
                    variant="outline"
                    key={work.id}
                    className="group/project h-full items-start overflow-hidden p-0"
                  >
                    <div className="w-full border-b bg-muted">
                      <AspectRatio ratio={16 / 9}>
                        {work.cover ? (
                          <img
                            src={work.cover}
                            alt={work.title[lang]}
                            loading="lazy"
                            className="size-full object-cover object-top transition-transform duration-300 motion-reduce:transition-none group-hover/project:scale-[1.02]"
                          />
                        ) : (
                          <div className="flex size-full items-center justify-center">
                            <FolderOpen className="size-8 text-muted-foreground" />
                          </div>
                        )}
                      </AspectRatio>
                    </div>
                    <ItemContent className="gap-3 p-5">
                      <ItemTitle className="text-lg">{work.title[lang]}</ItemTitle>
                      <ItemDescription className="line-clamp-none leading-7">
                        {work.content[lang]}
                      </ItemDescription>
                      <div className="flex flex-wrap gap-1.5">
                        {work.tags.map((tag) => (
                          <Badge variant="secondary" key={tag} className="font-normal">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {work.links.map((link) => (
                          <Button
                            key={link.label}
                            nativeButton={false}
                            render={<a href={link.url} target="_blank" rel="noreferrer" />}
                            variant="outline"
                            size="sm"
                          >
                            {link.label}
                            <ArrowUpRight />
                          </Button>
                        ))}
                      </div>
                    </ItemContent>
                  </Item>
                ))}
              </ItemGroup>
              <div className="mt-7 flex flex-col items-center gap-4">
                {pageCount > 1 && (
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#works"
                          text={t.previous}
                          aria-disabled={page === 1}
                          tabIndex={page === 1 ? -1 : 0}
                          className={page === 1 ? 'pointer-events-none opacity-40' : ''}
                          onClick={(e) => changePage(page - 1, e)}
                        />
                      </PaginationItem>
                      {Array.from({ length: pageCount }, (_, i) => (
                        <PaginationItem key={i}>
                          <PaginationLink
                            href="#works"
                            isActive={page === i + 1}
                            onClick={(e) => changePage(i + 1, e)}
                          >
                            {i + 1}
                          </PaginationLink>
                        </PaginationItem>
                      ))}
                      <PaginationItem>
                        <PaginationNext
                          href="#works"
                          text={t.next}
                          aria-disabled={page === pageCount}
                          tabIndex={page === pageCount ? -1 : 0}
                          className={page === pageCount ? 'pointer-events-none opacity-40' : ''}
                          onClick={(e) => changePage(page + 1, e)}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                )}
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <p className="text-xs text-muted-foreground" role="status">
                    {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, works.length)} /{' '}
                    {works.length}
                  </p>
                  <div className="flex items-center gap-2">
                    <label htmlFor="works-page-size" className="text-xs text-muted-foreground">
                      {lang === 'tw' ? '每頁筆數' : 'Items per page'}
                    </label>
                    <NativeSelect
                      id="works-page-size"
                      value={pageSize}
                      onChange={(event) => {
                        setPageSize(Number(event.target.value));
                        setPage(1);
                      }}
                    >
                      {[10, 20, 50, 100].map((size) => (
                        <NativeSelectOption key={size} value={size}>
                          {size}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
        <Separator />
        <footer className="flex items-center justify-between gap-4 py-7 text-xs text-muted-foreground">
          <span>
            © {new Date().getFullYear()} {data.en.name}
          </span>
          <Button nativeButton={false} render={<a href="#" />} variant="ghost" size="sm">
            {lang === 'tw' ? '回到頂端' : 'Back to top'}
          </Button>
        </footer>
      </main>
    </>
  );
}
