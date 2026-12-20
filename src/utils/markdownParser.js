/**
 * Parses markdown content with frontmatter into an object.
 * Format of frontmatter must be standard YAML enclosed in `---`
 */
export function parseFrontmatter(fileName, markdownContent) {
  const frontmatterRegex = /^---\s*([\s\S]*?)\s*---/;
  const match = frontmatterRegex.exec(markdownContent);
  const data = {};
  let content = markdownContent;

  if (match) {
    const fmString = match[1];
    fmString.split('\n').forEach(line => {
      // Split by first colon
      const colonIndex = line.indexOf(':');
      if (colonIndex !== -1) {
        const key = line.slice(0, colonIndex).trim();
        let value = line.slice(colonIndex + 1).trim();
        // Remove surrounding quotes if they exist
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.substring(1, value.length - 1);
        }
        data[key] = value;
      }
    });

    if (data.tags) {
      data.tags = typeof data.tags === 'string' ? data.tags.split(',').map(t => t.replace(/"/g, '').trim()) : data.tags;
    }

    // Remove the frontmatter block from content
    content = markdownContent.replace(match[0], '').trim();
  }
  
  // Extract slug from filename (e.g., './optimizing-dfs.md' -> 'optimizing-dfs')
  // Depending on how import.meta.glob returns keys, it might be an absolute or relative path
  const slug = fileName.split('/').pop().replace(/\.md$/, '');

  return {
    slug,
    metadata: data,
    content
  };
}

/**
 * Loads all posts from the `src/posts` directory using Vite's glob import
 */
let cachedPosts = null; // the files are bundled at build time, so one parse is enough

export function getAllPosts() {
  if (cachedPosts) return cachedPosts;
  // Use Vite's eager raw import to load content at build time
  const markdownFiles = import.meta.glob('../posts/*.md', { query: '?raw', import: 'default', eager: true });
  const posts = [];

  for (const path in markdownFiles) {
    const rawContent = markdownFiles[path];
    const post = parseFrontmatter(path, rawContent);
    posts.push(post);
  }

  // Define a sorting logic (descending by date)
  posts.sort((a, b) => {
    const dateA = new Date(a.metadata.date || '1970-01-01').getTime();
    const dateB = new Date(b.metadata.date || '1970-01-01').getTime();
    return dateB - dateA;
  });

  cachedPosts = posts;
  return posts;
}

/**
 * Gets a single post by its slug
 */
export function getPostBySlug(slug) {
  const posts = getAllPosts();
  return posts.find(post => post.slug === slug);
}

/**
 * Learn lessons: src/learn/lessons/<subject>/<name>.md, slug "<subject>/<name>",
 * served at /learn/<subject>/<name>. Same front matter as a post.
 */
let cachedLessons = null;

export function getAllLessons() {
  if (cachedLessons) return cachedLessons;
  const files = import.meta.glob('../learn/lessons/*/*.md', { query: '?raw', import: 'default', eager: true });
  cachedLessons = Object.entries(files).map(([path, raw]) => {
    const lesson = parseFrontmatter(path, raw);
    lesson.slug = path.split('/').slice(-2).join('/').replace(/\.md$/, '');
    return lesson;
  });
  return cachedLessons;
}

export function getLessonBySlug(slug) {
  return getAllLessons().find((l) => l.slug === slug);
}
