"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivate = exports.activate = void 0;
const vscode = require("vscode");
const ts = require("typescript");
function activate(context) {
    const completionProvider = new ArrayCompletionProvider();
    const disposable = vscode.languages.registerCompletionItemProvider(["typescript", "javascript"], completionProvider, ".");
    context.subscriptions.push(disposable);
}
exports.activate = activate;
class ArrayCompletionProvider {
    provideCompletionItems(document, position, token, context) {
        if (context.triggerCharacter !== ".") {
            return [];
        }
        const text = document.getText();
        const offset = document.offsetAt(position);
        if (!this.tsService) {
            this.tsService = this.createTypeScriptService(document);
        }
        if (this.isArrayContext(document, position)) {
            const completionItem = new vscode.CompletionItem("allNotEmpty", vscode.CompletionItemKind.Method);
            completionItem.detail = "(method) allNotEmpty(): boolean";
            completionItem.documentation = new vscode.MarkdownString("检查数组中的所有元素是否都不为空（非null、非undefined、非空字符串）");
            completionItem.insertText = new vscode.SnippetString("allNotEmpty()");
            return [completionItem];
        }
        return [];
    }
    createTypeScriptService(document) {
        const fileName = document.fileName;
        const sourceText = document.getText();
        const files = {};
        files[fileName] = sourceText;
        const servicesHost = {
            getScriptFileNames: () => [fileName],
            getScriptVersion: (fileName) => files[fileName] ? "1" : "0",
            getScriptSnapshot: (fileName) => {
                if (files[fileName]) {
                    return ts.ScriptSnapshot.fromString(files[fileName]);
                }
                // 尝试读取文件系统中的文件
                try {
                    if (ts.sys.fileExists(fileName)) {
                        const content = ts.sys.readFile(fileName);
                        if (content) {
                            files[fileName] = content;
                            return ts.ScriptSnapshot.fromString(content);
                        }
                    }
                }
                catch (error) {
                    console.warn(`Cannot read file ${fileName}:`, error);
                }
                return undefined;
            },
            getCurrentDirectory: () => {
                try {
                    const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
                    return workspaceFolder ? workspaceFolder.uri.fsPath : process.cwd();
                }
                catch {
                    return process.cwd();
                }
            },
            getCompilationSettings: () => ({
                target: ts.ScriptTarget.ES2020,
                module: ts.ModuleKind.CommonJS,
                lib: ["lib.es2020.d.ts"],
                allowJs: true,
                checkJs: false,
                jsx: ts.JsxEmit.React,
                moduleResolution: ts.ModuleResolutionKind.NodeJs,
                skipLibCheck: true,
                skipDefaultLibCheck: true
            }),
            getDefaultLibFileName: (options) => ts.getDefaultLibFilePath(options),
            fileExists: (fileName) => {
                return files[fileName] !== undefined || ts.sys.fileExists(fileName);
            },
            readFile: (fileName) => {
                if (files[fileName]) {
                    return files[fileName];
                }
                return ts.sys.readFile(fileName);
            },
            readDirectory: ts.sys.readDirectory,
            directoryExists: ts.sys.directoryExists,
            getDirectories: ts.sys.getDirectories,
        };
        return ts.createLanguageService(servicesHost);
    }
    isArrayContext(document, position) {
        const text = document.getText();
        const offset = document.offsetAt(position);
        let dotIndex = offset - 1;
        while (dotIndex >= 0 && text[dotIndex] !== ".") {
            dotIndex--;
        }
        if (dotIndex < 0) {
            return false;
        }
        let identifierStart = dotIndex - 1;
        while (identifierStart >= 0 && /[\w$]/.test(text[identifierStart])) {
            identifierStart--;
        }
        identifierStart++;
        if (identifierStart >= dotIndex) {
            return false;
        }
        const identifier = text.substring(identifierStart, dotIndex);
        if (!this.tsService) {
            return false;
        }
        // 首先尝试使用上下文推断，这样更可靠
        if (this.inferArrayTypeFromContext(document, identifierStart, dotIndex)) {
            return true;
        }
        // 如果上下文推断失败，再尝试TypeScript服务
        const fileName = document.fileName;
        try {
            const typeInfo = this.tsService.getQuickInfoAtPosition(fileName, identifierStart);
            if (typeInfo && typeInfo.displayParts) {
                const typeText = typeInfo.displayParts.map((p) => p.text).join("");
                return this.isArrayType(typeText);
            }
        }
        catch (error) {
            console.warn("TypeScript service error (fallback to context inference):", error instanceof Error ? error.message : String(error));
        }
        return false;
    }
    isArrayType(typeString) {
        return (typeString.includes("[]") ||
            typeString.includes("Array<") ||
            typeString.includes("ReadonlyArray<") ||
            /\w+\[\]/.test(typeString));
    }
    inferArrayTypeFromContext(document, start, end) {
        const text = document.getText();
        const identifier = text.substring(start, end);
        // 检查变量声明和类型注解
        const lines = text.split("\n");
        for (const line of lines) {
            if (line.includes(identifier)) {
                // 检查类型声明 (const arr: Type[] = ...)
                const typeDeclarationRegex = new RegExp(`\\b${identifier}\\s*:\\s*[\\w\\s<>]+\\[\\]|\\bArray<`, 'i');
                if (typeDeclarationRegex.test(line)) {
                    return true;
                }
                // 检查数组字面量赋值 (const arr = [1, 2, 3])
                const arrayLiteralRegex = new RegExp(`\\b${identifier}\\s*=\\s*\\[`, 'i');
                if (arrayLiteralRegex.test(line)) {
                    return true;
                }
                // 检查数组构造函数 (const arr = new Array())
                const arrayConstructorRegex = new RegExp(`\\b${identifier}\\s*=\\s*new\\s+Array\\s*\\(`, 'i');
                if (arrayConstructorRegex.test(line)) {
                    return true;
                }
                // 检查Array.from/Array.of调用
                const arrayMethodRegex = new RegExp(`\\b${identifier}\\s*=\\s*Array\\.(from|of)\\s*\\(`, 'i');
                if (arrayMethodRegex.test(line)) {
                    return true;
                }
            }
            // 检查数组方法调用
            const arrayMethodCallRegex = new RegExp(`\\b${identifier}\\.(push|pop|shift|unshift|slice|splice|concat|join|reverse|sort|indexOf|includes|find|findIndex|filter|map|forEach|reduce|some|every|length)\\b`, 'i');
            if (arrayMethodCallRegex.test(line)) {
                return true;
            }
        }
        return false;
    }
}
function deactivate() { }
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map