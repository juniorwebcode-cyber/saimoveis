export function updatePageSEO(opts: {
  title: string;
  description?: string;
  image?: string;
  noIndex?: boolean;
}) {
  document.title = opts.title;

  const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  if (opts.description) {
    setMeta('meta[name="description"]', 'name', 'description', opts.description);
    setMeta('meta[property="og:description"]', 'property', 'og:description', opts.description);
  }
  setMeta('meta[property="og:title"]', 'property', 'og:title', opts.title);
  if (opts.image) {
    setMeta('meta[property="og:image"]', 'property', 'og:image', opts.image);
  }
  setMeta('meta[name="robots"]', 'name', 'robots', opts.noIndex ? 'noindex, nofollow' : 'index, follow');
}
