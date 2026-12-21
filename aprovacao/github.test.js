import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarGithub, ErroGithub } from './github.js';
import { criarFetchFalso } from './fetch-falso.js';

const BASE = 'https://api.github.com/repos/Tryia/blog-colaborha';

test('lerPr pede o corpo em HTML com o token', async () => {
  const fetch = criarFetchFalso(() => ({ json: { number: 5, body_html: '<p>x</p>' } }));
  const pr = await criarGithub({ token: 'tk', fetch }).lerPr(5);
  assert.equal(pr.number, 5);
  const [c] = fetch.chamadas;
  assert.equal(c.url, `${BASE}/pulls/5`);
  assert.equal(c.method, 'GET');
  assert.equal(c.headers.accept, 'application/vnd.github.html+json');
  assert.equal(c.headers.authorization, 'Bearer tk');
  assert.equal(c.headers['x-github-api-version'], '2022-11-28');
  assert.equal(c.headers['user-agent'], 'blog-colaborha-aprovacao');
});

test('listarArquivos percorre as páginas', async () => {
  const pagina = (n, qtd) => Array.from({ length: qtd }, (_, i) => ({ filename: `p${n}/${i}.md` }));
  const fetch = criarFetchFalso(({ url }) => {
    const page = new URL(url).searchParams.get('page');
    return { json: page === '1' ? pagina(1, 100) : pagina(2, 3) };
  });
  const nomes = await criarGithub({ token: 'tk', fetch }).listarArquivos(5);
  assert.equal(nomes.length, 103);
  assert.equal(nomes[102], 'p2/2.md');
  assert.deepEqual(
    fetch.chamadas.map((c) => c.url),
    [`${BASE}/pulls/5/files?per_page=100&page=1`, `${BASE}/pulls/5/files?per_page=100&page=2`],
  );
  assert.equal(fetch.chamadas[0].headers.accept, 'application/vnd.github+json');
});

test('listarArquivos inclui o nome antigo de arquivos renomeados', async () => {
  const fetch = criarFetchFalso(() => ({
    json: [{ filename: 'src/content/blog/x.md', status: 'renamed', previous_filename: 'public/_headers' }, { filename: 'src/assets/blog/x.jpg', status: 'added' }],
  }));
  assert.deepEqual(await criarGithub({ token: 'tk', fetch }).listarArquivos(5), ['src/content/blog/x.md', 'public/_headers', 'src/assets/blog/x.jpg']);
});

test('mesclar usa merge commit e o sha mostrado', async () => {
  const fetch = criarFetchFalso(() => ({ json: { merged: true } }));
  await criarGithub({ token: 'tk', fetch }).mesclar(5, 'abc');
  const [c] = fetch.chamadas;
  assert.equal(c.url, `${BASE}/pulls/5/merge`);
  assert.equal(c.method, 'PUT');
  assert.deepEqual(JSON.parse(c.body), { merge_method: 'merge', sha: 'abc' });
});

test('fechar fecha o PR', async () => {
  const fetch = criarFetchFalso(() => ({ json: { state: 'closed' } }));
  await criarGithub({ token: 'tk', fetch }).fechar(5);
  const [c] = fetch.chamadas;
  assert.equal(c.url, `${BASE}/pulls/5`);
  assert.equal(c.method, 'PATCH');
  assert.deepEqual(JSON.parse(c.body), { state: 'closed' });
});

test('resposta de erro vira ErroGithub com o status', async () => {
  const fetch = criarFetchFalso(() => ({ status: 401, json: { message: 'Bad credentials' } }));
  await assert.rejects(criarGithub({ token: 'tk', fetch }).lerPr(5), (e) => e instanceof ErroGithub && e.status === 401);
});

test('lerArquivo decodifica o base64 do GitHub (UTF-8, em linhas) e devolve null em 404', async () => {
  const texto = 'Ajuste: troque "operação" por "operadora" ✓\n'.repeat(4);
  const content = Buffer.from(texto, 'utf8').toString('base64').replace(/(.{60})/g, '$1\n');
  const fetch = criarFetchFalso(({ url }) => (url.includes('/contents/docs/ajustes/a.md') ? { json: { encoding: 'base64', content } } : undefined));
  const gh = criarGithub({ token: 'tk', fetch });
  assert.equal(await gh.lerArquivo('docs/ajustes/a.md', 'artigo/a'), texto);
  assert.equal(fetch.chamadas[0].url, `${BASE}/contents/docs/ajustes/a.md?ref=artigo%2Fa`);
  assert.equal(await gh.lerArquivo('docs/ajustes/b.md', 'artigo/b'), null);
});

test('lerArquivo repassa erro que não é 404', async () => {
  const fetch = criarFetchFalso(() => ({ status: 401, json: { message: 'Bad credentials' } }));
  await assert.rejects(criarGithub({ token: 'tk', fetch }).lerArquivo('docs/ajustes/a.md', 'artigo/a'), ErroGithub);
});

test('gravarArquivo faz PUT no ramo com o conteúdo em base64 UTF-8', async () => {
  const fetch = criarFetchFalso(() => ({ status: 201, json: { content: {} } }));
  await criarGithub({ token: 'tk', fetch }).gravarArquivo({
    caminho: 'docs/ajustes/a.md',
    branch: 'artigo/a',
    conteudo: 'Ação ✓',
    mensagem: 'Pedido de ajuste: a',
  });
  const [c] = fetch.chamadas;
  assert.equal(c.method, 'PUT');
  assert.equal(c.url, `${BASE}/contents/docs/ajustes/a.md`);
  const corpo = JSON.parse(c.body);
  assert.deepEqual(corpo, { message: 'Pedido de ajuste: a', branch: 'artigo/a', content: Buffer.from('Ação ✓', 'utf8').toString('base64') });
});

test('lerCommit devolve a mensagem do commit', async () => {
  const fetch = criarFetchFalso(() => ({ json: { sha: 'abc', commit: { message: 'Ajuste: x\n\nO que mudou' } } }));
  assert.deepEqual(await criarGithub({ token: 'tk', fetch }).lerCommit('abc'), { message: 'Ajuste: x\n\nO que mudou' });
  assert.equal(fetch.chamadas[0].url, `${BASE}/commits/abc`);
});
