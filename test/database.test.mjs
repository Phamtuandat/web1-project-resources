import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insertComment } from '../public/js/api/database.js';

test('comments require a verified user and save the authenticated author', async () => {
  let payload;
  const supabase = {
    auth: { async getUser() { return { data: { user: null }, error: null }; } },
    from(table) {
      assert.equal(table, 'comments');
      return { async insert(value) { payload = value; return { error: null }; } };
    },
  };
  await assert.rejects(insertComment(supabase, 35, 'Test'), /Sign in/);
  assert.equal(payload, undefined);
  supabase.auth.getUser = async () => ({ data: { user: { id: 'member-id' } }, error: null });
  await insertComment(supabase, 35, '  Test  ');
  assert.deepEqual(payload, { blog_id: 35, message: 'Test', author_id: 'member-id' });
});

import { getBlogPage, getSearchResults } from '../public/js/api/database.js';
function queryClient(results) {
  const calls = [];
  return { calls, from(table) {
    const result = results[table];
    const query = { then(resolve, reject) { return Promise.resolve(typeof result === 'function' ? result(calls) : result).then(resolve, reject); } };
    for (const name of ['select', 'eq', 'not', 'or', 'order', 'range']) {
      query[name] = (...args) => { calls.push([table, name, ...args]); return query; };
    }
    return query;
  } };
}
test('blog query filters on the server, counts matches and requests two rows per page', async () => {
  const client = queryClient({ categories: { data: [{ id: 31 }], error: null }, information: { data: [{ id: 35 }], count: 6, error: null } });
  const result = await getBlogPage(client, { category: '31', keyword: 'coffee', page: 2 });
  assert.equal(result.page, 2);
  assert.equal(result.total, 3);
  assert.ok(client.calls.some(call => call[1] === 'eq' && call[2] === 'category_id' && call[3] === 31));
  assert.ok(client.calls.some(call => call[1] === 'range' && call[2] === 2 && call[3] === 3));
  assert.ok(client.calls.some(call => call[1] === 'or' && call[2].includes('description.ilike.')));
});
test('site search excludes blog categories in its database query', async () => {
  const client = queryClient({ information: { data: [], error: null } });
  await getSearchResults(client, 'coffee');
  assert.ok(client.calls.some(call => call[1] === 'not' && call[2] === 'category_id' && call[4] === '(31,32,33,34)'));
});

test('out-of-range blog URLs recover the total count and load the last page', async () => {
  const client = queryClient({
    categories: { data: [{ id: 31 }], error: null },
    information(calls) {
      const range = calls.filter(call => call[1] === 'range').at(-1);
      return range[2] > 4
        ? { data: null, count: null, error: { code: 'PGRST103' } }
        : { data: [{ id: 35 }], count: 5, error: null };
    },
  });
  const result = await getBlogPage(client, { page: 999 });
  assert.equal(result.page, 3);
  assert.equal(result.total, 3);
  assert.deepEqual(client.calls.filter(call => call[1] === 'range').map(call => call.slice(2)), [[1996, 1997], [0, 1], [4, 5]]);
});
