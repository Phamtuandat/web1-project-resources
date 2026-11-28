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
    .select('id,title,imagepath,description,category_id')
    .eq('id', id)
    .in('category_id', [1, 2, 3, 4, 5, 18, 19, 20, 31, 32, 33, 34])
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getPublicContent(supabase) {
  const [information, categories] = await Promise.all([
    supabase.from('information').select('id,created_at,title,imagepath,thumbpath,summary,description,category_id').order('id'),
    supabase.from('categories').select('id,name,type,order').order('order').order('id'),
  ]);
  if (information.error) throw information.error;
  if (categories.error) throw categories.error;
  return { information: information.data, categories: categories.data };
}

export async function getComments(supabase, blogId) {
  const { data, error } = await supabase.from('comments')
    .select('id,created_at,message,blog_id').eq('blog_id', blogId).order('id');
  if (error) throw error;
  return data;
}

export async function insertComment(supabase, blogId, message) {
  const { error } = await supabase.from('comments').insert({ blog_id: blogId, message: message.trim() });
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
