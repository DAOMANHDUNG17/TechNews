import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// ===== Luật cấm import sai chỗ (docs/tasks.md mục 1 "Quy tắc import") =====
// Lưu ý: trong flat config, khối sau GHI ĐÈ hẳn "no-restricted-imports" của khối trước
// (không gộp), nên khối của từng module phải chứa lại luật chung của frontend/backend.

const camFrontendGoiBackend = [
  {
    group: ["@/backend", "@/backend/*", "@/backend/**", "**/backend", "**/backend/**"],
    message: "Frontend chỉ được gọi Backend qua API (goiApi), không import trực tiếp.",
  },
  {
    group: ["@supabase/*", "@supabase/**"],
    message: "Frontend không được dùng Supabase trực tiếp; key Supabase chỉ nằm ở máy chủ. Gọi Backend qua API (goiApi).",
  },
];

const camBackendDungGiaoDien = [
  {
    group: ["antd", "antd/*", "antd/**", "@ant-design/*", "@ant-design/**"],
    message: "Backend không được dùng Ant Design; giao diện chỉ nằm trong frontend/.",
  },
  {
    group: ["@/frontend", "@/frontend/*", "@/frontend/**", "**/frontend", "**/frontend/**"],
    message: "Backend không được import code Frontend.",
  },
];

const cacModule = ["moduleA", "moduleB", "moduleC"];

function camModuleKhac(tang, moduleCuaMinh) {
  return cacModule
    .filter((m) => m !== moduleCuaMinh)
    .map((m) => ({
      group: [`@/${tang}/${m}`, `@/${tang}/${m}/**`, `**/${m}`, `**/${m}/**`],
      message: `${tang}/${moduleCuaMinh} không được import code của ${tang}/${m}. Cần dữ liệu của người khác thì gọi qua API của họ; code dùng chung để trong shared/.`,
    }));
}

function luatCamImport(patterns) {
  return { "no-restricted-imports": ["error", { patterns }] };
}

const luatImport = [
  { files: ["frontend/**/*.{js,jsx,ts,tsx}"], rules: luatCamImport(camFrontendGoiBackend) },
  { files: ["backend/**/*.{js,jsx,ts,tsx}"], rules: luatCamImport(camBackendDungGiaoDien) },
  ...cacModule.flatMap((m) => [
    {
      files: [`frontend/${m}/**/*.{js,jsx,ts,tsx}`],
      rules: luatCamImport([...camFrontendGoiBackend, ...camModuleKhac("frontend", m)]),
    },
    {
      files: [`backend/${m}/**/*.{js,jsx,ts,tsx}`],
      rules: luatCamImport([...camBackendDungGiaoDien, ...camModuleKhac("backend", m)]),
    },
  ]),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...luatImport,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
