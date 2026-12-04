/** QA measurement only: archives and installed-consumer JavaScript, no size promises. */
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, brotliCompressSync } from 'node:zlib';
const inventory = JSON.parse(readFileSync('/artifacts/distribution-packages.json'));
const packages = inventory.packages.map((pkg) => ({
    name: pkg.name,
    version: pkg.version,
    bytes: readFileSync('/artifacts/' + pkg.archive).length,
}));
const site = '/artifacts/distribution/site';
const bundles = existsSync(site)
    ? readdirSync(site).flatMap((id) => {
          const root = join(site, id);
          let names;
          try {
              names = readdirSync(root).filter((name) => name.endsWith('.js'));
          } catch {
              return [];
          }
          if (!names.length) return [];
          const bytes = names.map((name) => readFileSync(join(root, name)));
          return [
              {
                  consumer: id,
                  bytes: bytes.reduce((n, b) => n + b.length, 0),
                  gzipBytes: bytes.reduce((n, b) => n + gzipSync(b).length, 0),
                  brotliBytes: bytes.reduce((n, b) => n + brotliCompressSync(b).length, 0),
              },
          ];
      })
    : [];
const phase = process.env.AUR_ICON_MEASURE_PHASE ?? 'after';
mkdirSync('/artifacts/icons', { recursive: true });
writeFileSync(
    `/artifacts/icons/sizes-${phase}.json`,
    JSON.stringify(
        {
            sourceCommit: inventory.sourceCommit,
            sourceTreeSha256: inventory.sourceTreeSha256,
            packages,
            bundles,
        },
        null,
        2,
    ),
);
console.log(
    `ICON SIZE ${phase}: ${packages.length} archives, ${bundles.length} installed consumer builds`,
);
