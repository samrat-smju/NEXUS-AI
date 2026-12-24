import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import path from 'node:path';
import fs from 'node:fs/promises';

const root = path.resolve(process.env.NEXUS_WORKSPACE || process.cwd());
const blocked = new Set(['.git','node_modules','dist','release','.next']);
function resolvePath(relativePath: string): string {
  const target = path.resolve(root, relativePath);
  if (target !== root && !target.startsWith(root + path.sep)) throw new Error('Path is outside the workspace.');
  if (path.relative(root,target).split(path.sep).some(part => blocked.has(part) || part.startsWith('.env'))) throw new Error('Path excluded for safety.');
  return target;
}
const server = new McpServer({ name: 'nexus-workspace', version: '0.1.0' });
server.tool('workspace_summary','List the first level of the configured workspace.',{},async()=>{
  const items=await fs.readdir(root,{withFileTypes:true});
  const lines=items.filter(item=>!blocked.has(item.name)&&!item.name.startsWith('.env')).slice(0,100).map(item=>(item.isDirectory()?'[dir] ':'[file] ')+item.name);
  return {content:[{type:'text',text:'Workspace: '+root+'\n'+lines.join('\n')}]};
});
server.tool('list_workspace_files','List files in a workspace subfolder.',{directory:z.string().default('.')},async({directory})=>{
  const items=await fs.readdir(resolvePath(directory),{withFileTypes:true});
  const lines=items.filter(item=>!blocked.has(item.name)&&!item.name.startsWith('.env')).slice(0,150).map(item=>item.name);
  return {content:[{type:'text',text:lines.join('\n')}]};
});
server.tool('read_workspace_file','Read a text file up to 200 KB.',{file_path:z.string()},async({file_path})=>{
  const file=resolvePath(file_path); const stat=await fs.stat(file);
  if(!stat.isFile())throw new Error('Not a file.');
  if(stat.size>200000)throw new Error('File exceeds the 200 KB limit.');
  return {content:[{type:'text',text:await fs.readFile(file,'utf8')}]};
});
await server.connect(new StdioServerTransport());
