import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm';
import Handlebars from 'https://cdn.jsdelivr.net/npm/handlebars@4.7.8/+esm';
import { initAuth } from './auth.js';
import { getHomeContent, getDetail, getAboutContent, getPublicContent, getComments, insertComment, insertContact, insertSubscription, getBlogPage, getSearchResults } from './api/database.js';

const supabaseUrl = 'https://hfhxhdzedhzseznbjhsz.supabase.co';
const supabasePublishableKey = 'sb_publishable_fWLTLohWYdIeY3AlgPnfAg_5EJ-LDhn';

export const supabase = createClient(supabaseUrl, supabasePublishableKey);
initAuth(supabase.auth);

export async function fetchPublicContent() {
  const { information, categories } = await getPublicContent(supabase);
  return { information: decorateContent(information, categories), categories };
}

function decorateContent(information, categories = []) {
  return information.map(item => ({
    ...item,
    date: formatDate(item.created_at),
    authorName: item.author?.name || 'Anonymous',
    commentCount: item.comments?.length || 0,
    categoryName: categories.find(category => category.id === item.category_id)?.name || '',
    summaryText: new DOMParser().parseFromString(item.summary || '', 'text/html').body.textContent,
    descriptionText: new DOMParser().parseFromString(item.description || '', 'text/html').body.textContent,
    isBlog: categories.some(category => category.id === item.category_id && category.type === 'blogs'),
  }));
}

export async function fetchBlogPage(options) {
  const result = await getBlogPage(supabase, options);
  return { ...result, information: decorateContent(result.information, result.categories) };
}

export async function fetchSearchResults(keyword) {
  return decorateContent(await getSearchResults(supabase, keyword));
}

export async function fetchComments(id) {
  return (await getComments(supabase, Number(id))).map(item => ({ ...item,
    authorName: item.author?.name || 'Anonymous',
    date: formatDate(item.created_at),
  }));
}

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-US', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Ho_Chi_Minh',
  });
}

export async function postComment(id, message) {
  await insertComment(supabase, Number(id), message);
}

export async function sendContact(contact) {
  await insertContact(supabase, contact);
}

export async function subscribe(email) {
  await insertSubscription(supabase, email);
}

export function renderView(templateId, elementId, data) {
  const template = document.getElementById(templateId).innerHTML;
  document.getElementById(elementId).innerHTML = Handlebars.compile(template)(data);
}

export async function fetchHomeContent() {
  const data = await getHomeContent(supabase);
  return data.map(item => {
    if (item.category_id !== 3) return item;
    const date = new Date(item.created_at);
    return {
      ...item,
      month: new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(date),
      day: date.getUTCDate(),
    };
  });
}

export async function fetchAboutContent() {
  const { information, testimonials } = await getAboutContent(supabase);
  return {
    information: information.map(item => {
      if (item.category_id !== 2) return item;
      const summary = new DOMParser().parseFromString(item.summary || '', 'text/html');
      return {
        ...item,
        heading: summary.querySelector('h2')?.textContent || '',
        text: summary.querySelector('p')?.textContent || summary.body.textContent,
      };
    }),
    testimonials,
  };
}

export async function fetchDetail(id) {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return null;
  const data = await getDetail(supabase, Number(id));
  if (!data) return null;
  const parsed = new DOMParser().parseFromString(data.description || '', 'text/html');
  const paragraphs = [...parsed.body.querySelectorAll('p')].map(paragraph => paragraph.textContent);
  if (!paragraphs.length && parsed.body.textContent.trim()) paragraphs.push(parsed.body.textContent.trim());
  return { ...data, paragraphs };
}

export function showExistingDetail(id) {
  const details = document.getElementById('details');
  const existing = [...details.querySelectorAll('[data-content-id]')]
    .find(article => article.dataset.contentId === id);
  if (!existing) {
    details.textContent = 'Content not found.';
    return;
  }
  details.querySelectorAll('[data-content-id]').forEach(article => { article.hidden = article !== existing; });
  document.getElementById('details-loading')?.remove();
}
