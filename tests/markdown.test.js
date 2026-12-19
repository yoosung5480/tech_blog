import assert from 'node:assert/strict';
import test from 'node:test';
import { renderMarkdown } from '../src/shared/data/markdown.ts';

test('목차에는 서식을 제거한 한글 제목과 중복되지 않는 앵커를 사용한다', () => {
  const source = '## **실행** `SSH`\n### 실행 SSH\n## 실행 SSH\n#### 세부 사항';
  const { html, toc } = renderMarkdown(source);
  assert.deepEqual(toc, [
    { id: '실행-ssh', text: '실행 SSH', level: 2 },
    { id: '실행-ssh-2', text: '실행 SSH', level: 3 },
    { id: '실행-ssh-3', text: '실행 SSH', level: 2 },
  ]);
  for (const { id } of toc) assert.ok(html.includes(`id="${id}"`));
  assert.notEqual(renderMarkdown('## Main').toc[0].id, 'main');
});

test('표와 상대 경로를 유지하고 HTML과 알 수 없는 언어의 코드는 이스케이프한다', () => {
  const { html } = renderMarkdown([
    '|이름|값|\n|---|---|\n|이전|1|',
    '![자료](./content/images/a.png)\n[실험](./content/demo.py)',
    '<script>실행</script>',
    '~~~unknown\n<b>본문</b>\n~~~',
  ].join('\n\n'));
  assert.match(html, /<table>/);
  assert.ok(html.includes('src="./content/images/a.png"'));
  assert.ok(html.includes('href="./content/demo.py"'));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;b&gt;/);
});

test('수식, Mermaid와 복사 가능한 코드 블록은 필요한 경우에만 표시한다', () => {
  const math = renderMarkdown('기울기 $x$\n\n$$\nx^2\n$$');
  assert.equal(math.hasMath, true);
  assert.match(math.html, /katex-display/);
  const graph = renderMarkdown('~~~mermaid\ngraph LR\n A --> B\n~~~');
  assert.equal(graph.hasMermaid, true);
  assert.equal(graph.hasCode, false);
  assert.match(graph.html, /<pre class="mermaid">graph LR\n A --&gt; B/);
  const code = renderMarkdown('~~~yaml\nname: test\n~~~');
  assert.equal(code.hasCode, true);
  assert.match(code.html, /data-copy/);
  assert.match(code.html, /hljs-attr/);
  assert.equal(code.hasMath, false);
  assert.equal(code.hasMermaid, false);
});

test('렌더링 설정을 끄면 원문과 일반 코드가 남는다', () => {
  const source = '## 시작\n\n$x$\n\n~~~mermaid\ngraph LR\n A --> B\n~~~';
  const result = renderMarkdown(source, { math: false, mermaid: false, toc: false, codeCopy: false });
  assert.deepEqual(result.toc, []);
  assert.equal(result.hasMath, false);
  assert.equal(result.hasMermaid, false);
  assert.ok(result.html.includes('$x$'));
  assert.match(result.html, /<pre><code/);
  assert.doesNotMatch(result.html, /data-copy/);
});
