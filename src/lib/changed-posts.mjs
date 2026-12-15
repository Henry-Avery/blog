// Offline builds can filter assets on disk. Online previews check the PR revision.
export function changedPosts(files, exists = () => true) {
  const slugs = new Set();
  for (const file of files) {
    const post = file.match(/^src\/content\/posts\/([^/]+)\.md$/);
    const image = file.match(/^src\/content\/posts\/images\/([^/]+)\//);
    const cover = file.match(/^public\/images\/([^/]+)\.[^.]+$/);
    const asset = image?.[1] ?? cover?.[1];
    if (post) slugs.add(post[1]);
    if (asset && exists(asset)) slugs.add(asset);
  }
  return [...slugs];
}

export function previewSlugs(files) {
  const paths = files.filter(f => f.status !== "removed").map(f => f.filename);
  return changedPosts(paths).filter(slug => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug));
}
