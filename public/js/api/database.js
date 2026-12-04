export async function getHomeContent(supabase) {
  const { data, error } = await supabase
    .from('information')
    .select('id,created_at,title,imagepath,summary,category_id')
    .in('category_id', [1, 3])
    .order('id');
  if (error) throw error;
  return data;
}

export async function getDetail(supabase, id) {
  const { data, error } = await supabase
    .from('information')
    .select('id,title,imagepath,description,category_id,created_at,author:users(name)')
    .eq('id', id)
    .in('category_id', [1, 2, 3, 4, 5, 18, 19, 20, 31, 32, 33, 34])
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getPublicContent(supabase) {
  const [information, categories] = await Promise.all([
    supabase.from('information').select('id,created_at,title,imagepath,thumbpath,summary,description,category_id,author:users(name),comments(id)').order('id'),
    supabase.from('categories').select('id,name,type,order').order('order').order('id'),
  ]);
  if (information.error) throw information.error;
  if (categories.error) throw categories.error;
  return { information: information.data, categories: categories.data };
}

export async function getComments(supabase, blogId) {
  const { data, error } = await supabase.from('comments')
    .select('id,created_at,message,blog_id,author:users(name)').eq('blog_id', blogId).order('created_at', { ascending: false }).order('id', { ascending: false });
  if (error) throw error;
  return data;
}

export async function insertComment(supabase, blogId, message) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error('Sign in to add a comment.');
  const { error } = await supabase.from('comments').insert({ blog_id: blogId, message: message.trim(), author_id: user.id });
  if (error) throw error;
}

export async function insertContact(supabase, contact) {
  const { error } = await supabase.from('contacts').insert(contact);
  if (error) throw error;
}

export async function getAboutContent(supabase) {
  const [information, testimonials] = await Promise.all([
    supabase.from('information')
      .select('id,title,imagepath,thumbpath,summary,category_id')
      .in('category_id', [2, 4, 5])
      .order('id'),
    supabase.from('testimonials')
      .select('id,message,users(name,email)')
      .order('id'),
  ]);
  if (information.error) throw information.error;
  if (testimonials.error) throw testimonials.error;
  return { information: information.data, testimonials: testimonials.data };
}

export async function insertSubscription(supabase, email) {
  const { error } = await supabase
    .from('subscriptions')
    .insert({ email: email.trim().toLowerCase() });
  if (error) throw error;
}

function searchFilter(keyword) {
  const pattern = '%' + keyword.replace(/[\\%_]/g, '\\$&') + '%';
  const quoted = '"' + pattern.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
  return ['title', 'summary', 'description'].map(column => `${column}.ilike.${quoted}`).join(',');
}

export async function getBlogPage(supabase, { category, keyword = '', page = 1 } = {}) {
  const { data: categories, error: categoryError } = await supabase.from('categories')
    .select('id,name,type,order').eq('type', 'blogs').order('order').order('id');
  if (categoryError) throw categoryError;
  const categoryId = categories.find(item => String(item.id) === category)?.id;
  let currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const query = () => {
    let request = supabase.from('information')
      .select('id,created_at,title,thumbpath,summary,category_id,author:users(name),comments(id),category:categories!inner(type)', { count: 'exact' })
      .eq('category.type', 'blogs').order('created_at', { ascending: false }).order('id');
    if (categoryId) request = request.eq('category_id', categoryId);
    if (keyword.trim()) request = request.or(searchFilter(keyword.trim()));
    return request.range((currentPage - 1) * 2, currentPage * 2 - 1);
  };
  const requestedPage = currentPage;
  let result = await query();
  if (result.error?.code === 'PGRST103') {
    currentPage = 1;
    result = await query();
  }
  if (result.error) throw result.error;
  const total = Math.ceil((result.count || 0) / 2);
  const targetPage = Math.min(requestedPage, Math.max(1, total));
  if (currentPage !== targetPage) {
    currentPage = targetPage;
    result = await query();
  }
  if (result.error) throw result.error;
  return { information: result.data, categories, page: currentPage, total };
}

export async function getSearchResults(supabase, keyword = '') {
  let query = supabase.from('information')
    .select('id,title,thumbpath,summary,category_id').not('category_id', 'in', '(31,32,33,34)').order('id');
  if (keyword.trim()) query = query.or(searchFilter(keyword.trim()));
  const { data, error } = await query;
  if (error) throw error;
  return data;
}
