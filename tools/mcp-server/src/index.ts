import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import path from 'node:path';
import fs from 'node:fs/promises';
import { isExcludedWorkspaceEntry, resolveWorkspacePath } from './path-security.js';

const root = await fs.realpath(path.resolve(process.env.NEXUS_WORKSPACE || process.cwd()));
const server = new McpServer({ name: 'nexus-workspace', version: '0.2.0' });

server.tool('workspace_summary', 'List the first level of the configured workspace.', {}, async () => {
  const items = await fs.readdir(root, { withFileTypes: true });
  const visible = items.filter((item) => !item.isSymbolicLink() && !isExcludedWorkspaceEntry(item.name)).slice(0, 100);
  const lines = visible.map((item) => (item.isDirectory() ? '[dir] ' : '[file] ') + item.name);
  return { content: [{ type: 'text', text: 'Workspace: ' + root + '\n' + lines.join('\n') }] };
});

server.tool(
  'list_workspace_files',
  'List files in a workspace subfolder. Excludes secrets, symlinks, source-control data, dependencies, and build output.',
  { directory: z.string().default('.') },
  async ({ directory }) => {
    const folder = await resolveWorkspacePath(root, directory);
    const items = await fs.readdir(folder, { withFileTypes: true });
    const visible = items.filter((item) => !item.isSymbolicLink() && !isExcludedWorkspaceEntry(item.name)).slice(0, 150);
    return { content: [{ type: 'text', text: visible.map((item) => item.name).join('\n') || '(empty directory)' }] };
  }
);

server.tool(
  'read_workspace_file',
  'Read a text file up to 200 KB from the configured workspace. Secret and generated paths are blocked.',
  { file_path: z.string() },
  async ({ file_path }) => {
    const file = await resolveWorkspacePath(root, file_path);
    const stat = await fs.stat(file);
    if (!stat.isFile()) throw new Error('Requested path is not a regular file.');
    if (stat.size > 200_000) throw new Error('File exceeds the 200 KB read limit.');
    return { content: [{ type: 'text', text: await fs.readFile(file, 'utf8') }] };
  }
);

await server.connect(new StdioServerTransport());
