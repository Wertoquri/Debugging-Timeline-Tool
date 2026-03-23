import type { PluginObj, types as t } from "@babel/core";

interface PluginOptions {
  importPath?: string;
  exclude?: string[];
  include?: string[];
  trackArguments?: boolean;
  trackReturnValue?: boolean;
}

export default function babelPluginAutoInstrument(
  { types: t }: { types: typeof t },
  options: PluginOptions = {},
): PluginObj {
  const {
    importPath = "debug-timeline-tool/core",
    exclude = [],
    include = [],
    trackArguments = true,
    trackReturnValue = true,
  } = options;

  let trackerImported = false;
  let trackerBinding: string | null = null;

  function shouldExclude(filename: string | undefined): boolean {
    if (!filename) return false;
    return exclude.some((pattern) => filename.includes(pattern));
  }

  function createWrapCall(
    t: typeof import("@babel/core").types,
    functionName: string,
    node:
      | t.FunctionExpression
      | t.ArrowFunctionExpression
      | t.FunctionDeclaration,
  ): t.CallExpression {
    const wrapArgs: (t.StringLiteral | t.Identifier)[] = [
      t.stringLiteral(functionName),
    ];

    return t.callExpression(t.identifier(`${trackerBinding}.__wrapFunction`), [
      node,
      ...wrapArgs,
    ]);
  }

  return {
    name: "auto-instrument",

    pre() {
      trackerImported = false;
      trackerBinding = null;
    },

    visitor: {
      Program: {
        enter(path, state) {
          if (shouldExclude(state.filename)) {
            return;
          }

          const hasInclude = include.length > 0;
          if (hasInclude && !include.some((p) => state.filename?.includes(p))) {
            return;
          }

          trackerBinding = path.scope.generateUidIdentifier("autoTracker").name;

          const importDeclaration = t.importDeclaration(
            [t.importDefaultSpecifier(t.identifier(trackerBinding))],
            t.stringLiteral(importPath),
          );

          path.unshiftContainer("body", importDeclaration);
          trackerImported = true;

          path.traverse({
            FunctionDeclaration(path) {
              const node = path.node;
              const id = node.id;

              if (!id || !id.name) return;
              if (node.generator || node.async) return;

              const functionName = id.name;
              const wrapped = createWrapCall(t, functionName, node);

              path.replaceWith(
                t.functionDeclaration(
                  id,
                  node.params,
                  t.blockStatement([
                    t.returnStatement(
                      t.callExpression(
                        t.memberExpression(wrapped, t.identifier("apply")),
                        [t.thisExpression(), t.identifier("arguments")],
                      ),
                    ),
                  ]),
                ),
              );
            },

            VariableDeclarator(path) {
              const { id, init } = path.node;

              if (
                t.isFunctionExpression(init) ||
                t.isArrowFunctionExpression(init)
              ) {
                if (!t.isIdentifier(id)) return;

                const functionName = id.name;
                const wrapped = createWrapCall(t, functionName, init);

                path.node.init = wrapped;
              }
            },

            ObjectMethod(path) {
              const { node, parent } = path;

              if (!t.isIdentifier(parent)) return;

              const objectName = parent.name;
              const methodName = t.isIdentifier(node.key)
                ? node.key.name
                : t.isStringLiteral(node.key)
                  ? node.key.value
                  : null;

              if (!methodName) return;

              const functionName = `${objectName}.${methodName}`;
              const funcNode = t.functionExpression(
                t.identifier(methodName),
                node.params,
                node.body,
              );

              const wrapped = createWrapCall(t, functionName, funcNode);

              path.replaceWith(
                t.objectProperty(node.key, wrapped, node.computed),
              );
            },

            ClassMethod(path) {
              const { node, parentPath } = path;

              if (!parentPath.isClassBody()) return;

              const classDecl = parentPath.parent;
              if (!t.isClassDeclaration(classDecl)) return;

              const className = classDecl.id?.name || "AnonymousClass";
              const methodName = t.isIdentifier(node.key)
                ? node.key.name
                : t.isStringLiteral(node.key)
                  ? node.key.value
                  : null;

              if (!methodName) return;
              if (node.kind === "constructor") return;

              const functionName = `${className}.${methodName}`;

              const funcNode = t.functionExpression(
                t.identifier(methodName),
                node.params,
                node.body,
              );

              const wrapped = createWrapCall(t, functionName, funcNode);

              path.replaceWith(
                t.classMethod(
                  node.kind,
                  node.key,
                  node.params,
                  t.blockStatement([
                    t.returnStatement(
                      t.callExpression(
                        t.memberExpression(wrapped, t.identifier("apply")),
                        [t.thisExpression(), t.identifier("arguments")],
                      ),
                    ),
                  ]),
                ),
              );
            },
          });
        },

        exit(path, state) {
          if (shouldExclude(state.filename)) return;

          if (trackerImported && trackerBinding) {
            const setupCall = t.callExpression(
              t.memberExpression(
                t.identifier(trackerBinding),
                t.identifier("enable"),
              ),
              [],
            );

            path.pushContainer("body", t.expressionStatement(setupCall));
          }
        },
      },
    },
  };
}

export { babelPluginAutoInstrument };
