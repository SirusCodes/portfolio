import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import astro from "eslint-plugin-astro";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
	{
		ignores: ["dist/**", ".astro/**"]
	},
	{
		files: ["**/*.{js,mjs,cjs,ts,tsx,astro}"],
		languageOptions: {
			globals: {
				...globals.browser,
				...globals.node
			}
		}
	},
	js.configs.recommended,
	...tseslint.configs.recommended,
	...astro.configs["flat/recommended"],
	eslintConfigPrettier
);
