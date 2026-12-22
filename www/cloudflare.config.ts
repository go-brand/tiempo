import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "tiempo-docs",
		compatibilityDate: "2026-07-12",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "src/server.ts",
		workersDev: false,
		observability: {
			enabled: true,
		},
		assets: {
			runWorkerFirst: [
				"/",
				"/date-fns",
				"/docs",
				"/docs/*",
				"/guides",
				"/guides/*",
				"/blog",
				"/blog/*",
				"/.well-known/*",
			],
		},
		domains: [
			"tiempo.gobrand.app",
		],
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
