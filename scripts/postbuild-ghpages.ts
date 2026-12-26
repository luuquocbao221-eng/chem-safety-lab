import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const distDir = join(process.cwd(), 'dist');
if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

// Create GitHub Pages .nojekyll so assets starting with _ are served properly
writeFileSync(join(distDir, '.nojekyll'), '', 'utf-8');

// Create SPA 404.html redirect for GitHub Pages deep links (works on both username.github.io/repo and custom CNAME)
const html404 = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Redirecting — ChemSafetyLab</title>
    <script>
      // Auto-detect whether deployed at root custom domain (e.g. *.js.org, *.is-a.dev) or /repo-name/ on github.io
      var isGithubIoProjectPage = window.location.hostname.endsWith('.github.io');
      var pathSegmentsToKeep = isGithubIoProjectPage ? 1 : 0;
      var l = window.location;
      l.replace(
        l.protocol + '//' + l.hostname + (l.port ? ':' + l.port : '') +
        l.pathname.split('/').slice(0, 1 + pathSegmentsToKeep).join('/') + '/?/' +
        l.pathname.slice(1).split('/').slice(pathSegmentsToKeep).join('/').replace(/&/g, '~and~') +
        (l.search ? '&' + l.search.slice(1).replace(/&/g, '~and~') : '') +
        l.hash
      );
    </script>
  </head>
  <body></body>
</html>
`;

writeFileSync(join(distDir, '404.html'), html404, 'utf-8');
console.log('[postbuild-ghpages] Generated dist/.nojekyll and dist/404.html');
