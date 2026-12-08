import js from "@eslint/js";
import noOnlyTests from "eslint-plugin-no-only-tests";
import unicornPlugin from "eslint-plugin-unicorn";

import { globPatterns } from "../lib/glob-patterns.js";
import { ruleOptions } from "../lib/rule-options.js";

/** @type {import("eslint").Linter.Config[]} */
export const javascript = [
  js.configs.recommended,
  unicornPlugin.configs.recommended,
  {
    rules: {
      // Turn of too opinionated rules
      // https://github.com/sindresorhus/eslint-plugin-unicorn/issues/896
      "unicorn/name-replacements": "off", // Renamed from unicorn/prevent-abbreviations
      "unicorn/filename-case": "off",
      "unicorn/no-asterisk-prefix-in-documentation-comments": "off", // Conflicts with the formatters (Oxfmt) which keep the asterisk prefix in JSDoc blocks
      "unicorn/no-nested-ternary": "off",
      "unicorn/no-null": "off",
      "unicorn/no-useless-undefined": "off",
      "unicorn/prefer-query-selector": "off",
      // Also turn off the following rules because they're too opinionated
      "unicorn/consistent-function-scoping": "off", // This rule forces to move arrow functions up the scope where it is often more readable to keep the function in the scope where it is used called.
      "unicorn/consistent-boolean-name": "off", // Too noisy: flags established React/DOM prop names like `open`, `checked` or `disabled`, and predicate functions like `authorize()` or `matches()` that read naturally without a boolean prefix.
      "unicorn/import-style": "off", // The default of import-style is highly subjective and not always the best choice. E.g. bundlers are able to tree-shake named imports easier than default imports.
      "unicorn/max-nested-calls": "off", // Schema builders (e.g. valibot, zod) nest calls by design: v.object({ a: v.optional(v.array(v.string())) })
      "unicorn/no-array-for-each": "off",
      "unicorn/no-array-reduce": "off",
      "unicorn/no-break-in-nested-loop": "off", // Forces extracting any nested loop body into a function just to use continue/break, even when the target is unambiguous.
      "unicorn/no-computed-property-existence-check": "off", // Only correct for true key-presence checks; misfires on `value && typeof value === "object"` truthiness guards, whose Object.hasOwn() "fix" changes behavior.
      "unicorn/no-unreadable-for-of-expression": "off", // Flags common idioms like `for (const x of foo() ?? [])` as too complex, forcing an extra variable for no readability gain.
      "unicorn/no-non-function-verb-prefix": "off", // Flags common UI names like `createButton` for "the create button" element.
      "unicorn/no-object-as-default-parameter": "off", // This rule also complains about the object when we already use destructuring. E.g. it would complain about the following pattern which is perfectly fine: { github = false, jsr = false } = { github: true, jsr: true }
      "unicorn/no-single-promise-in-promise-methods": "off", // It makes sense to use Promise.all() with a single promise when we expect more to be added later. In that case we don't want to refactor the code, but just add the new promise.
      "unicorn/prefer-global-this": "off", // Too many false positives
      "unicorn/prefer-ternary": "off",
      "unicorn/require-array-join-separator": "off",
      "unicorn/single-line-block-comment-style": "off", // Would force every single-line JSDoc annotation (e.g. `/** @type {...} */`) into multiline form, contradicting standard JSDoc convention.
      "unicorn/prefer-import-meta-properties": "error",
      "unicorn/prefer-then-catch": "off", // Its fix (`.then().catch()`) is reported by unicorn/prefer-await anyway. Rewriting to `await` with try/catch fixes both.
      // These rules suggest APIs that the `es2025` lib of our TypeScript base config doesn't declare
      // (and that older runtimes lack), so following them produces type errors:
      // - Array.fromAsync() is ES2026 (only in TypeScript's `esnext.array` lib)
      // - Iterator.zip() isn't declared in any TypeScript lib yet
      "unicorn/prefer-array-from-async": "off",
      "unicorn/prefer-iterator-zip": "off",
      // Code is mostly written by coding agents now. These rules have no reliable autofix, fire
      // often and add little long-term consistency, so every report costs an edit loop for no gain.
      "unicorn/no-await-expression-member": "off", // Its fix only covers `const x = (await y).z`; `expect((await y).z)` and other inline uses need a manual rewrite that only adds a temporary variable.
      "unicorn/prefer-simple-condition-first": "off", // No autofix: every report needs a manual short-circuit review, and a careless reorder breaks guards like `obj && obj.x`.
      // Core no-negated-condition and no-useless-concat are not enabled on purpose: the unicorn
      // equivalents report the same code and ship an autofix, while the core rules don't.
    },
  },
  {
    linterOptions: {
      reportUnusedDisableDirectives: "warn",
    },
  },
  {
    files: globPatterns.javascript,
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  },
  {
    rules: {
      // Possible Problems
      // ----------------------------------------------
      "array-callback-return": "warn", // https://eslint.org/docs/latest/rules/array-callback-return
      "no-await-in-loop": "warn", // https://eslint.org/docs/latest/rules/no-await-in-loop
      "no-constructor-return": "warn", // https://eslint.org/docs/latest/rules/no-constructor-return
      "no-duplicate-imports": "warn", // https://eslint.org/docs/latest/rules/no-duplicate-imports
      "no-promise-executor-return": "warn", // https://eslint.org/docs/latest/rules/no-promise-executor-return
      "no-self-compare": "warn", // https://eslint.org/docs/latest/rules/no-self-compare
      "no-template-curly-in-string": "warn", // https://eslint.org/docs/latest/rules/no-template-curly-in-string
      "no-unmodified-loop-condition": "warn", // https://eslint.org/docs/latest/rules/no-unmodified-loop-condition
      "no-unreachable-loop": "warn", // https://eslint.org/docs/latest/rules/no-unreachable-loop
      "no-useless-assignment": "warn", // https://eslint.org/docs/latest/rules/no-useless-assignment
      "require-atomic-updates": "warn", // https://eslint.org/docs/latest/rules/require-atomic-updates

      // Suggestions
      // ----------------------------------------------
      "accessor-pairs": "warn", // https://eslint.org/docs/latest/rules/accessor-pairs
      "block-scoped-var": "warn", // https://eslint.org/docs/latest/rules/block-scoped-var
      camelcase: ["warn", ruleOptions.camelcase], // https://eslint.org/docs/latest/rules/camelcase
      "consistent-return": "warn", // https://eslint.org/docs/latest/rules/consistent-return
      "dot-notation": "warn", // https://eslint.org/docs/latest/rules/dot-notation
      eqeqeq: ["warn", "always", { null: "ignore" }], // https://eslint.org/docs/latest/rules/eqeqeq
      "func-style": ["warn", "declaration"], // https://eslint.org/docs/latest/rules/func-style
      "grouped-accessor-pairs": ["warn", "setBeforeGet"], // https://eslint.org/docs/latest/rules/grouped-accessor-pairs
      "max-depth": ["warn", 5], // https://eslint.org/docs/latest/rules/max-depth
      // Callbacks nest by design in React code (tests are exempt below), so the limit is looser.
      "max-nested-callbacks": ["warn", 5], // https://eslint.org/docs/latest/rules/max-nested-callbacks
      // Positional arguments of the same type can be swapped without a type error.
      "max-params": ["warn", { max: 4 }], // https://eslint.org/docs/latest/rules/max-params
      "no-alert": "warn", // https://eslint.org/docs/latest/rules/no-alert
      "no-array-constructor": "warn", // https://eslint.org/docs/latest/rules/no-array-constructor
      "no-bitwise": "warn", // https://eslint.org/docs/latest/rules/no-bitwise
      "no-caller": "warn", // https://eslint.org/docs/latest/rules/no-caller
      "no-else-return": "warn", // https://eslint.org/docs/latest/rules/no-else-return
      "no-eval": "warn", // https://eslint.org/docs/latest/rules/no-eval
      "no-extend-native": "warn", // https://eslint.org/docs/latest/rules/no-extend-native
      "no-extra-bind": "warn", // https://eslint.org/docs/latest/rules/no-extra-bind
      "no-extra-label": "warn", // https://eslint.org/docs/latest/rules/no-extra-label
      "no-implicit-globals": "warn", // https://eslint.org/docs/latest/rules/no-implicit-globals
      // Only the boolean check: `!!value` reads as a typo, `Boolean(value)` states the intent. `+x`, `""+x` etc. stay allowed.
      "no-implicit-coercion": ["warn", { boolean: true, number: false, string: false }], // https://eslint.org/docs/latest/rules/no-implicit-coercion
      "no-implied-eval": "warn", // https://eslint.org/docs/latest/rules/no-implied-eval
      "no-iterator": "warn", // https://eslint.org/docs/latest/rules/no-iterator
      "no-label-var": "warn", // https://eslint.org/docs/latest/rules/no-label-var
      "no-labels": "warn", // https://eslint.org/docs/latest/rules/no-labels
      "no-lone-blocks": "warn", // https://eslint.org/docs/latest/rules/no-lone-blocks
      "no-multi-str": "warn", // https://eslint.org/docs/latest/rules/no-multi-str
      "no-new": "warn", // https://eslint.org/docs/latest/rules/no-new
      "no-new-func": "warn", // https://eslint.org/docs/latest/rules/no-new-func
      "no-new-wrappers": "warn", // https://eslint.org/docs/latest/rules/no-new-wrappers
      "no-object-constructor": "warn", // https://eslint.org/docs/latest/rules/no-object-constructor
      "no-octal-escape": "warn", // https://eslint.org/docs/latest/rules/no-octal-escape
      "no-proto": "warn", // https://eslint.org/docs/latest/rules/no-proto
      "no-restricted-exports": [
        "warn",
        {
          restrictedNamedExports: [
            // If "then" is a function, the module will not be loadedable by an async import()
            // because it looks like a promise. The JS engine will call the .then() function in that case
            // Since this is super confusing, let's warn the user about it
            "then",
          ],
        },
      ], // https://eslint.org/docs/latest/rules/no-restricted-exports
      "no-restricted-globals": ["warn", "event"], // https://eslint.org/docs/latest/rules/no-restricted-globals
      "no-restricted-syntax": ["warn", "WithStatement"], // https://eslint.org/docs/latest/rules/no-restricted-syntax
      "no-script-url": "warn", // https://eslint.org/docs/latest/rules/no-script-url
      "no-sequences": "warn", // https://eslint.org/docs/latest/rules/no-sequences
      "no-throw-literal": "warn", // https://eslint.org/docs/latest/rules/no-throw-literal
      "no-undef-init": "warn", // https://eslint.org/docs/latest/rules/no-undef-init
      "no-unneeded-ternary": "warn", // https://eslint.org/docs/latest/rules/no-unneeded-ternary
      "no-unused-expressions": ["warn", ruleOptions["no-unused-expressions"]], // https://eslint.org/docs/latest/rules/no-unused-expressions
      "no-unused-vars": ["error", ruleOptions["no-unused-vars"]],
      "no-useless-call": "warn", // https://eslint.org/docs/latest/rules/no-useless-call
      "no-useless-computed-key": "warn", // https://eslint.org/docs/latest/rules/no-useless-computed-key
      "no-useless-constructor": "warn", // https://eslint.org/docs/latest/rules/no-useless-constructor
      "no-useless-escape": "warn", // https://eslint.org/docs/latest/rules/no-useless-escape
      "no-useless-rename": "warn", // https://eslint.org/docs/latest/rules/no-useless-rename
      "no-useless-return": "warn", // https://eslint.org/docs/latest/rules/no-useless-return
      "no-var": "warn", // https://eslint.org/docs/latest/rules/no-var
      "object-shorthand": ["warn", "always"], // https://eslint.org/docs/latest/rules/object-shorthand
      "one-var": ["warn", "never"], // https://eslint.org/docs/latest/rules/one-var
      "prefer-arrow-callback": "warn", // https://eslint.org/docs/latest/rules/prefer-arrow-callback
      "prefer-const": "warn", // https://eslint.org/docs/latest/rules/prefer-const
      "prefer-exponentiation-operator": "warn", // https://eslint.org/docs/latest/rules/prefer-exponentiation-operator
      "prefer-numeric-literals": "warn", // https://eslint.org/docs/latest/rules/prefer-numeric-literals
      "prefer-object-has-own": "warn", // https://eslint.org/docs/latest/rules/prefer-object-has-own
      "prefer-promise-reject-errors": "warn", // https://eslint.org/docs/latest/rules/prefer-promise-reject-errors
      "prefer-regex-literals": "warn", // https://eslint.org/docs/latest/rules/prefer-regex-literals
      "prefer-rest-params": "warn", // https://eslint.org/docs/latest/rules/prefer-rest-params
      "prefer-spread": "warn", // https://eslint.org/docs/latest/rules/prefer-spread
      strict: "warn", // https://eslint.org/docs/latest/rules/strict
      "symbol-description": "warn", // https://eslint.org/docs/latest/rules/symbol-description
      yoda: ["warn", "never"], // https://eslint.org/docs/latest/rules/yoda

      // Layout & Formatting
      // ----------------------------------------------
      "unicode-bom": "warn", // https://eslint.org/docs/latest/rules/unicode-bom
    },
  },
  {
    files: globPatterns.tests,
    plugins: {
      "no-only-tests": noOnlyTests,
    },
    rules: {
      camelcase: "off", // Mock payloads often mirror external casing conventions.
      "max-depth": "off", // Nested describe blocks are often the clearest structure.
      "max-nested-callbacks": "off", // Nested test callbacks are idiomatic in test frameworks.
      "no-await-in-loop": "off", // Await in loops is pretty common in Playwright tests.
      "no-new": "off", // Constructor side effects are often asserted directly in tests.
      "no-only-tests/no-only-tests": "error", // Should show a warning when a test is focussed (overridden to off when using vitest config).
      "no-constant-condition": "off", // Constants are often used in tests to assert loop body runs at most once.
      "no-unreachable-loop": "off", // Unreachable loops are sometimes used in tests to assert loop body runs at most once.
      "no-unused-expressions": "off", // Assertion styles (e.g. chai) use expression statements.
      "prefer-arrow-callback": "off", // Function callbacks are needed for this-binding tests.
      "require-yield": "off", // Generators without yield are common in test helpers/setup.
      "unicorn/no-global-object-property-assignment": "off", // Test setup often assigns globals on purpose (e.g. `globalThis.window` from jsdom).
      "unicorn/no-top-level-assignment-in-function": "off", // Tests commonly use `let server; beforeAll(() => { server = … })`.
      "unicorn/no-unreadable-iife": "off", // Mocks and fixtures are written once and rarely read.
      "unicorn/no-unreadable-object-destructuring": "off", // Mocks and fixtures are written once and rarely read.
      "unicorn/no-unnecessary-global-this": "off", // Test setup often uses `globalThis` explicitly to make global access obvious.
      "unicorn/prefer-single-call": "off", // Multiple `Array#push()` / `classList` calls are often clearer in test setup than one merged call.
      "unicorn/prefer-top-level-await": "off", // Top-level await might slow down the test suite start up.
    },
  },
];

export default javascript;
