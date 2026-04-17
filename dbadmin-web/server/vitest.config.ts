import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // 约定:单测放在同级 __tests__/ 目录的 *.test.ts,或与源文件同目录的 *.test.ts
    include: ['src/**/__tests__/**/*.test.ts', 'src/**/*.test.ts'],
    globals: false,
  },
});
