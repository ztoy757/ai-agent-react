/**
 * ファイル操作ツールの実装
 *
 * MCP の tools/call で渡される arguments オブジェクトを受け取り、
 * 実行結果を返す。パスはプロジェクトルートからの相対パスに限定し、
 * ワークスペース外参照（../ による脱出など）は拒否する。
 */

import path from "path";
import fs from "fs/promises";

/** 操作を許可するルート（サーバーのカレントディレクトリ＝プロジェクトルート） */
const WORKSPACE_ROOT = process.cwd();

/**
 * 相対パスを解決し、ワークスペース内かどうかを検証する。
 * ワークスペース外を指すパスはエラーを投げる（MCP のセキュリティ推奨に沿う）。
 * @param {string} relativePath - プロジェクトルートからの相対パス
 * @returns {string} 絶対パス
 */
function resolveSafe(relativePath) {
  const resolved = path.resolve(WORKSPACE_ROOT, relativePath || ".");
  const rootWithSep = WORKSPACE_ROOT + path.sep;
  const isInside =
    resolved === WORKSPACE_ROOT || resolved.startsWith(rootWithSep);
  if (!isInside) {
    throw new Error(`パスがワークスペース外を参照しています: ${relativePath}`);
  }
  return resolved;
}

/**
 * ファイルを読み取る（MCP ツール: read_file）
 * @param {object} args - MCP の arguments。path (必須), encoding (任意)
 * @returns {Promise<{ content?: string, path?: string, error?: string }>}
 */
export async function readFile(args) {
  const { path: filePath, encoding = "utf8" } = args || {};
  const resolved = resolveSafe(filePath);
  try {
    const content = await fs.readFile(resolved, encoding);
    return { content: String(content), path: resolved };
  } catch (err) {
    return { error: err.message };
  }
}

/**
 * ファイルに書き込む（MCP ツール: write_file）
 * @param {object} args - MCP の arguments。path (必須), content (必須)
 * @returns {Promise<{ path?: string, written?: boolean, error?: string }>}
 */
export async function writeFile(args) {
  const { path: filePath, content } = args || {};
  const resolved = resolveSafe(filePath);
  try {
    await fs.writeFile(resolved, content ?? "", "utf8");
    return { path: resolved, written: true };
  } catch (err) {
    return { error: err.message };
  }
}

/**
 * ディレクトリ内のエントリ一覧を返す（MCP ツール: list_directory）
 * @param {object} args - MCP の arguments。path (任意、省略時は "." )
 * @returns {Promise<{ path?: string, entries?: Array<{ name: string, type: string }>, error?: string }>}
 */
export async function listDirectory(args) {
  const { path: dirPath = "." } = args || {};
  const resolved = resolveSafe(dirPath);
  try {
    const entries = await fs.readdir(resolved, { withFileTypes: true });
    const list = entries.map((e) => ({
      name: e.name,
      type: e.isDirectory() ? "directory" : "file",
    }));
    return { path: resolved, entries: list };
  } catch (err) {
    return { error: err.message };
  }
}

/**
 * ファイルを削除する（MCP ツール: delete_file）。ディレクトリは削除しない。
 * @param {object} args - MCP の arguments。path (必須)
 * @returns {Promise<{ path?: string, deleted?: boolean, error?: string }>}
 */
export async function deleteFile(args) {
  const { path: filePath } = args || {};
  const resolved = resolveSafe(filePath);
  try {
    await fs.unlink(resolved);
    return { path: resolved, deleted: true };
  } catch (err) {
    return { error: err.message };
  }
}

/** MCP のツール名と実装の対応表（tools/call の name でルーティングする） */
export const fileToolHandlers = {
  read_file: readFile,
  write_file: writeFile,
  list_directory: listDirectory,
  delete_file: deleteFile,
};
