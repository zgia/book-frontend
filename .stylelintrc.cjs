module.exports = {
  extends: [
    'stylelint-config-standard',
    'stylelint-config-recommended-vue',
    'stylelint-config-recess-order',
  ],
  defaultSeverity: 'warning',
  overrides: [
    {
      files: ['**/*.less'],
      customSyntax: 'postcss-less',
    },
    {
      // .scss 用 sass 语法解析，否则 @forward / // 注释 会被当成 CSS 报错
      files: ['**/*.scss'],
      customSyntax: 'postcss-scss',
    },
  ],
  rules: {
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'plugin',
          'forward',
          'use',
          'mixin',
          'include',
          'if',
          'else',
          'each',
          'function',
          'return',
        ],
      },
    ],
    // 字体名保持约定大小写（Windows / macOS 的系统字体名）
    'value-keyword-case': [
      'lower',
      {
        camelCaseSvgKeywords: true,
        ignoreKeywords: ['BlinkMacSystemFont', 'Georgia', 'Menlo'],
      },
    ],
    // 项目统一使用 BEM 命名（block__element--modifier），放宽 kebab-case 限制
    'selector-class-pattern': [
      '^[a-z][a-z0-9]*(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?$',
      {
        message: 'Expected class selector to be kebab-case or BEM',
      },
    ],
    'rule-empty-line-before': [
      'always',
      {
        except: ['after-single-line-comment', 'first-nested'],
      },
    ],
    'selector-pseudo-class-no-unknown': [
      true,
      {
        ignorePseudoClasses: ['deep'],
      },
    ],
  },
};
