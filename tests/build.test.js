import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { stringify } from 'yaml';
import { build } from 'vite';
import { blogConfig } from '../vite.config.ts';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'tech-blog-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const config = {
    site: { title: '개발 노트', description: '공부 기록', language: 'ko' },
    author: { name: '작성자', github: 'https://github.com/example', portfolio: 'https://example.org/' },
    posts: { perPage: 2, sortBy: 'date', sortOrder: 'desc' },
    navigation: { previousNext: 'category' },
    sidebar: { categories: true, archives: true, tags: true },
    rendering: { math: true, mermaid: true, toc: true, codeCopy: true },
  };
  const output = path => join(root, 'dist', path);
  return {
    config,
    async generate(siteUrl = 'https://example.org/tech_blog/') {
      writeFileSync(join(root, 'blog.config.yaml'), stringify(config));
      await build({ ...blogConfig(root, siteUrl), configFile: false, logLevel: 'silent' });
    },
    post(path, title, metadata = {}) {
      const dir = join(root, 'posts', path);
      mkdirSync(join(dir, 'content'), { recursive: true });
      writeFileSync(join(dir, 'config.yaml'), stringify({ title, description: '글 요약', ...metadata }));
      writeFileSync(join(dir, 'content.md'), '## 본문 제목');
      return dir;
    },
    read: path => readFileSync(output(path), 'utf8'),
    exists: path => existsSync(output(path)),
  };
}

function assertLink(html, rel, href) {
  const links = html.match(/<(?:a|link)\b[^>]*>/g) ?? [];
  assert.ok(links.some(link => link.includes(`rel="${rel}"`) && link.includes(`href="${href}"`)), href);
}

test('프로젝트 경로 아래에 목록과 본문, 카테고리별 이전 글과 다음 글을 생성한다', async t => {
  const { post, generate, read } = fixture(t);
  post('Backend/2026-11-30-first', '첫 글');
  post('Backend/2027-01-03-last', '마지막 글');
  post('LLM/2026-12-02-model', '다른 카테고리 글');
  const dir = post('Backend/2026-12-01-fastapi-intro', '서버 만들기', {
    tags: ['Python'], seo_title: 'FastAPI 시작하기',
  });
  writeFileSync(join(dir, 'content.md'), '## 본문 제목\n\n[예제](./content/example.py)');
  writeFileSync(join(dir, 'content/example.py'), 'print(42)');
  await generate();

  const home = read('index.html');
  assert.match(home, /마지막 글[\s\S]*다른 카테고리 글/);
  assert.doesNotMatch(home, /서버 만들기/);
  for (const path of ['page/2', 'categories/backend', 'tags/python', 'archives/2026/12']) {
    assert.ok(read(`${path}/index.html`).includes('href="/tech_blog/backend/fastapi-intro/"'), path);
  }
  const page = read('backend/fastapi-intro/index.html');
  assert.match(page, /<title>[^<]*FastAPI 시작하기/);
  assert.match(page, /<meta\b(?=[^>]*name="description")[^>]*content="글 요약"/);
  assert.match(page, /<meta\b[^>]*property="og:title"/);
  assertLink(page, 'canonical', 'https://example.org/tech_blog/backend/fastapi-intro/');
  assert.match(page, /<h2[^>]*>[^<]*본문 제목/);
  assertLink(page, 'prev', '/tech_blog/backend/first/');
  assertLink(page, 'next', '/tech_blog/backend/last/');
  assert.equal(read('backend/fastapi-intro/content/example.py'), 'print(42)');
});

test('메뉴가 홈의 About me로 연결되고 소개 아래에 설정한 연락처가 표시된다', async t => {
  const { config, post, generate, read } = fixture(t);
  const { author } = config;
  author.name = '김개발';
  author.bio = '서버 & <웹> 개발자';
  author.email = 'hello@example.org';
  post('Backend/2026-12-01-api', '서버 만들기');
  await generate();

  const home = read('index.html');
  for (const page of [home, read('backend/api/index.html')]) {
    assert.ok(page.includes('href="/tech_blog/#about-me"'));
  }
  const [, profile, contact] = home.match(/id="about-me"([\s\S]*?)Contact([\s\S]*)/) ?? [];
  assert.match(profile, /About me/i);
  assert.ok(profile.includes(author.name));
  assert.ok(profile.includes('서버 &amp; &lt;웹&gt; 개발자'));
  assert.ok(contact.includes(`href="mailto:${author.email}"`));
  assert.ok(contact.replace(/<[^>]*>/g, '').includes(author.email));
  const portfolio = contact.indexOf(`href="${author.portfolio}"`);
  assert.ok(portfolio >= 0 && portfolio < contact.indexOf(`href="${author.github}"`));
});

test('글을 이동하거나 삭제하면 이전 경로와 빈 분류, 페이지, 사이트맵 항목도 사라진다', async t => {
  const { config, post, generate, read, exists } = fixture(t);
  config.posts.perPage = 1;
  const moving = post('Backend/2026-11-01-guide', '가이드');
  const removed = post('DevOps/2026-12-01-old', '삭제할 글', { tags: ['SSH'] });
  await generate();
  assert.ok(exists('page/2/index.html'));
  assert.ok(exists('tags/ssh/index.html'));
  assert.ok(read('sitemap.xml').includes('https://example.org/tech_blog/backend/guide/'));

  renameSync(moving, join(removed, '..', '2026-12-02-guide'));
  rmSync(removed, { recursive: true });
  config.site.title = '새 블로그';
  await generate();
  assert.match(read('index.html'), /새 블로그/);
  assert.match(read('categories/devops/index.html'), /가이드/);
  assert.match(read('archives/2026/12/index.html'), /가이드/);
  const sitemap = read('sitemap.xml');
  assert.ok(sitemap.includes('https://example.org/tech_blog/devops/guide/'));
  for (const old of ['backend/guide', 'devops/old', 'categories/backend', 'archives/2026/11', 'tags/ssh', 'page/2']) {
    assert.ok(!exists(`${old}/index.html`), old);
    assert.ok(!sitemap.includes(`/${old}/`), old);
  }
});

test('존재하지 않는 날짜와 날짜만 다른 중복 URL은 거부한다', async t => {
  const { post, generate } = fixture(t);
  const invalid = post('Backend/2026-02-30-invalid', '잘못된 날짜');
  await assert.rejects(generate);
  rmSync(invalid, { recursive: true });
  post('Backend/2026-12-01-api', '첫 글');
  post('Backend/2026-12-02-api', '두 번째 글');
  await assert.rejects(generate);
});

test('글이 없어도 빌드하고 정렬, 사이드바, 본문 옵션을 설정에서 읽는다', async t => {
  const { config, post, generate, read } = fixture(t);
  await generate(null);
  assert.match(read('index.html'), /아직 작성한 글이 없습니다/);
  config.posts = { perPage: 10, sortBy: 'title', sortOrder: 'asc' };
  config.sidebar = { categories: false, archives: false, tags: false };
  config.navigation.previousNext = false;
  config.rendering.toc = false;
  post('배포/2026-07-10-first', '가나다');
  post('배포/2026-07-11-second', '라마바');
  await generate('https://example.org/blog');
  const home = read('index.html');
  assert.match(home, /가나다[\s\S]*라마바/);
  assert.doesNotMatch(home, /<aside/);
  assert.ok(home.includes(`href="/blog/${encodeURIComponent('배포')}/first/"`));
  assert.doesNotMatch(read('배포/first/index.html'), /aria-label="목차"|rel="next"/);
});

test('같은 날 작성한 글도 URL로 구분하고 날짜와 URL 순서대로 연결한다', async t => {
  const { config, post, generate, read } = fixture(t);
  config.posts = { perPage: 2, sortBy: 'title', sortOrder: 'asc' };
  post('DevOps/2026-11-28-pages', '가 배포', { tags: ['GitHub Actions'] });
  post('DevOps/2026-11-28-jobs', '나 병렬 실행', { tags: ['GitHub Actions'] });
  post('DevOps/2026-12-19-ssh', '다 접속');
  await generate();
  const jobs = read('devops/jobs/index.html');
  const pages = read('devops/pages/index.html');
  assertLink(jobs, 'next', '/tech_blog/devops/pages/');
  assertLink(pages, 'prev', '/tech_blog/devops/jobs/');
  assertLink(pages, 'next', '/tech_blog/devops/ssh/');
  for (const path of ['tags/github-actions', 'archives/2026/11']) {
    const html = read(`${path}/index.html`);
    assert.match(html, /가 배포[\s\S]*나 병렬 실행/);
    assert.doesNotMatch(html, /다 접속/);
  }
});

test('React 초기 데이터에 본문과 로컬 경로가 중복되지 않고 특수 문자가 보존된다', async t => {
  const { config, post, generate, read, exists } = fixture(t);
  const title = 'HTML </script> & "테스트"';
  config.site.language = 'en';
  const dir = post('Demo/2026-11-28-preview', title);
  writeFileSync(join(dir, 'content.md'), '## 기호\n\n이 본문은 한 번만 표시된다.\n\n`$&`');
  await generate('https://example.org/a/b');
  const page = read('demo/preview/index.html');
  assert.ok(page.includes('<html lang="en">'));
  assert.ok(page.includes('HTML &lt;/script&gt; &amp;'));
  assert.ok(page.includes('<code>$&amp;</code>'));
  assert.equal(page.split('이 본문은 한 번만 표시된다.').length, 2);
  assert.ok(!page.includes(dir));
  const [, data] = page.match(/<script id="blog-data" type="application\/json">(.*?)<\/script>/);
  const props = JSON.parse(data);
  assert.equal(props.page.post.title, title);
  assert.equal(props.basePath, '/a/b/');
  assert.ok(!('html' in props.page.content));
  const [, entry] = page.match(/<script type="module"[^>]*src="\/a\/b\/(assets\/[^"]+\.js)"/);
  assert.ok(exists(entry));
  assert.ok(exists('favicon.svg') && exists('fonts/font.css'));
});

test('수식과 Mermaid를 사용하는 글에만 배포 경로가 반영된 리소스를 연결한다', async t => {
  const { config, post, generate, read, exists } = fixture(t);
  const dir = post('Demo/2026-11-28-render', '그림과 수식');
  writeFileSync(join(dir, 'content.md'), '$x^2$\n\n~~~mermaid\ngraph LR\n A --> B\n~~~');
  await generate();
  const assets = ['assets/mermaid.min.js', 'assets/katex/katex.min.css'];
  for (const file of assets) {
    assert.ok(exists(file));
    assert.ok(read('demo/render/index.html').includes(`/tech_blog/${file}`));
    assert.ok(!read('index.html').includes(file));
  }
  config.rendering.mermaid = false;
  config.rendering.math = false;
  await generate();
  for (const file of assets) assert.ok(!exists(file));
});
