import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

// Node 24's --check does not strip .ts syntax. Parse/strip without executing
// the Deno handler, then syntax-check the resulting ESM without loading imports.
const source=readFileSync(new URL('../fn/inventory-share/index.ts',import.meta.url),'utf8');
const folder=mkdtempSync(join(tmpdir(),'wa-inventory-types-'));
try{
  const target=join(folder,'inventory-share.mjs');
  writeFileSync(target,stripTypeScriptTypes(source,{mode:'strip'}));
  execFileSync(process.execPath,['--check',target],{stdio:'inherit'});
  console.log('inventory-share TypeScript syntax passed');
}finally{
  rmSync(folder,{recursive:true,force:true});
}
