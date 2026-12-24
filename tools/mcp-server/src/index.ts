import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import path from 'node:path';
import fs from 'node:fs/promises';

const workspace = path.resolve(process.env.NEXUS_WORKSPACE || process.cwd());
const blocked = new Set(['.git','node_modules','dist','release','.next','.env']);
function safePath(relativePath:string){
 const target=path.resolve(workspace,relativePath);
 if(target!==workspace && !target.startsWith(workspace+path.sep)) throw new Error('Path is outside the configured workspace.');
 const parts=path.relative(workspace,target).split(path.sep);
 if(parts.some(p=>blocked.has(p)||p.startsWith('.env'))) throw new Error('This path is excluded for safety.');
 return target;
}
const server=new McpServer({name:'nexus-ai-workspace',version:'0.1.0'});
server.tool('workspace_summary','Return the configured workspace and a short directory overview.',{},async()=>{
 const entries=await fs.readdir(workspace,{withFileTypes:true});
 const names=entries.filter(e=>!blocked.has(e.name)&&!e.name.startsWith('.env')).slice(0,80).map(e=>`${e.isDirectory()?'[dir] ':'[file] '}${e.name}`);
 return {content:[{type:'text',text:`Workspace: ${workspace}\n\n${names.join('\n')}`}]} ;
});
server.tool('list_workspace_files','List files in a workspace folder. Hidden secret files and generated folders are excluded.',{directory:z.string().default('.')},async({directory})=>{
 const target=safePath(directory); const entries=await fs.readdir(target,{withFileTypes:true});
 const names=entries.filter(e=>!blocked.has(e.name)&&!e.name.startsWith('.env')).slice(0,150).map(e=>`${e.isDirectory()?'[dir] ':'[file] '}${e.name}`);
 return {content:[{type:'text',text:names.join('\n')||'(empty directory)'}]};
});
server.tool('read_workspace_file','Read a text file from the workspace. Secret and generated paths are blocked; files are limited to 200 KB.',{file_path:z.string()},async({file_path})=>{
 const target=safePath(file_path); const stat=await fs.stat(target);
 if(!stat.isFile()) throw new Error('The requested path is not a file.');
 if(stat.size>200_000) throw new Error('File exceeds the 200 KB read limit.');
 const content=await fs.readFile(target,'utf8'); return {content:[{type:'text',text:content}]};
});
await server.connect(new StdioServerTransport());
