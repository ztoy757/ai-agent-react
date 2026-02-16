/**
 * ファイル操作ツールの定義（MCP 仕様に準拠）
 *
 * MCP (Model Context Protocol) の Tool 型:
 * - name: ツールの一意な識別子
 * - description: 機能の人間が読める説明
 * - inputSchema: パラメータを定義する JSON Schema
 *
 * @see https://modelcontextprotocol.io/specification/2024-11-05/server/tools
 */

/** MCP 形式のツール定義の配列（name, description, inputSchema） */
export const mcpFileTools = [
  {
    name: "read_file",
    description:
      "指定したパスのファイルを読み取る。パスはプロジェクトルートからの相対パス。",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "読み取るファイルの相対パス",
        },
        encoding: {
          type: "string",
          description: "エンコーディング（省略時は utf8）",
        },
      },
      required: ["path"],
    },
  },
  {
    name: "write_file",
    description:
      "指定したパスにファイルを書き込む。パスはプロジェクトルートからの相対パス。",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "書き込むファイルの相対パス",
        },
        content: {
          type: "string",
          description: "書き込む内容",
        },
      },
      required: ["path", "content"],
    },
  },
  {
    name: "list_directory",
    description:
      "指定したディレクトリ内のファイル・フォルダ一覧を返す。パスはプロジェクトルートからの相対パス。省略時はルート直下。",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "一覧を取得するディレクトリの相対パス（省略可）",
        },
      },
      required: [],
    },
  },
  {
    name: "delete_file",
    description:
      "指定したパスのファイルを削除する。パスはプロジェクトルートからの相対パス。ディレクトリは削除できない。",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "削除するファイルの相対パス",
        },
      },
      required: ["path"],
    },
  },
];
